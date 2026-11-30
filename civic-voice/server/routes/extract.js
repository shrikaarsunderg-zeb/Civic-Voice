import express from 'express';
import { extractComplaint } from '../services/ai.js';

const router = express.Router();

const LANGUAGE_RE = /^[a-z]{2}-[A-Z]{2}$/;

router.post('/', async (req, res, next) => {
  try {
    const { transcript, language } = req.body || {};

    if (typeof transcript !== 'string' || transcript.trim().length === 0) {
      return res.status(400).json({ error: 'transcript is required and must be a non-empty string' });
    }

    if (transcript.length > 3000) {
      return res.status(400).json({ error: 'transcript must be at most 3000 characters' });
    }

    if (typeof language !== 'string' || !LANGUAGE_RE.test(language)) {
      return res.status(400).json({ error: 'language is required and must match xx-XX format (e.g., hi-IN)' });
    }

    const extracted = await extractComplaint(transcript, language);
    return res.json(extracted);
  } catch (err) {
    if (err.isAIError) {
      console.error('Extraction AI error:', err.message);
      return res.status(502).json({ error: 'AI service unavailable. Please try again.' });
    }
    return next(err);
  }
});

export default router;
