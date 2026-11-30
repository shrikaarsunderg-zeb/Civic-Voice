import express from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const router = express.Router();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.join(__dirname, '..', 'data', 'complaints.json');

const ALLOWED_CATEGORIES = new Set(['Roads', 'Water', 'Electricity', 'Sanitation', 'Other']);
const ALLOWED_URGENCIES = new Set(['low', 'medium', 'high']);

let writeQueue = Promise.resolve();

async function readStore() {
  try {
    const raw = await fs.readFile(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      counter: Number.isInteger(parsed.counter) ? parsed.counter : 0,
      complaints: Array.isArray(parsed.complaints) ? parsed.complaints : []
    };
  } catch (err) {
    if (err.code === 'ENOENT') {
      return { counter: 0, complaints: [] };
    }
    throw err;
  }
}

function withStoreLock(fn) {
  const next = writeQueue.then(fn, fn);
  writeQueue = next.catch(() => {});
  return next;
}

function trimStr(val) {
  return typeof val === 'string' ? val.trim() : '';
}

router.get('/', async (_req, res, next) => {
  try {
    const store = await readStore();
    return res.json(store.complaints);
  } catch (err) {
    return next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const id = trimStr(req.params.id).toUpperCase();
    const store = await readStore();
    const found = store.complaints.find((c) => c.trackingId === id);
    if (!found) {
      return res.status(404).json({ error: 'Complaint not found' });
    }
    return res.json(found);
  } catch (err) {
    return next(err);
  }
});

export const createComplaintHandler = async (req, res, next) => {
  try {
    const body = req.body || {};

    const category = trimStr(body.category);
    const department = trimStr(body.department);
    const description = trimStr(body.description);
    const urgency = trimStr(body.urgency);
    const citizenName = trimStr(body.citizenName);
    const contact = trimStr(body.contact);
    const location = trimStr(body.location);
    const originalTranscript = trimStr(body.originalTranscript);
    const englishSummary = trimStr(body.englishSummary);
    const language = trimStr(body.language) || 'hi-IN';

    if (!category || !ALLOWED_CATEGORIES.has(category)) {
      return res.status(400).json({
        error: 'category must be one of: Roads, Water, Electricity, Sanitation, Other'
      });
    }
    if (!department) {
      return res.status(400).json({ error: 'department is required' });
    }
    if (!description) {
      return res.status(400).json({ error: 'description is required' });
    }
    if (description.length > 2000) {
      return res.status(400).json({ error: 'description must be at most 2000 characters' });
    }
    if (!urgency || !ALLOWED_URGENCIES.has(urgency)) {
      return res.status(400).json({ error: 'urgency must be one of: low, medium, high' });
    }
    if (!citizenName) {
      return res.status(400).json({ error: 'citizenName is required' });
    }
    if (citizenName.length > 100) {
      return res.status(400).json({ error: 'citizenName must be at most 100 characters' });
    }
    if (!contact) {
      return res.status(400).json({ error: 'contact is required' });
    }
    if (contact.length > 100) {
      return res.status(400).json({ error: 'contact must be at most 100 characters' });
    }
    if (location.length > 200) {
      return res.status(400).json({ error: 'location must be at most 200 characters' });
    }

    const result = await withStoreLock(async () => {
      const store = await readStore();
      store.counter += 1;
      const trackingId = `VC-2026-${String(store.counter).padStart(6, '0')}`;
      const record = {
        trackingId,
        status: 'received',
        createdAt: new Date().toISOString(),
        originalTranscript: originalTranscript.slice(0, 3000),
        category,
        department: department.slice(0, 150),
        location,
        description,
        englishSummary: englishSummary.slice(0, 500),
        urgency,
        missingFields: Array.isArray(body.missingFields) ? body.missingFields : [],
        citizenName,
        contact,
        language
      };
      store.complaints.push(record);
      await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
      await fs.writeFile(DATA_FILE, JSON.stringify(store, null, 2), 'utf8');
      return { trackingId, status: 'received' };
    });

    return res.status(201).json(result);
  } catch (err) {
    return next(err);
  }
};

router.post('/', createComplaintHandler);

// DELETE /api/complaints  – clear all complaints (demo only)
router.delete('/', async (_req, res, next) => {
  try {
    await withStoreLock(async () => {
      await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
      await fs.writeFile(DATA_FILE, JSON.stringify({ counter: 0, complaints: [] }, null, 2), 'utf8');
    });
    return res.json({ message: 'All complaints cleared.' });
  } catch (err) {
    return next(err);
  }
});

export default router;
