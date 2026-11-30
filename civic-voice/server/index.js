import 'dotenv/config';
import express from 'express';
import rateLimit from 'express-rate-limit';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import transcribeRouter from './routes/transcribe.js';
import extractRouter from './routes/extract.js';
import complaintsRouter from './routes/complaints.js';

if (!process.env.GROQ_API_KEY || !process.env.GROQ_API_KEY.trim()) {
  console.error(
    'Missing GROQ_API_KEY. Please copy .env.example to .env and add your GROQ_API_KEY before starting the server.'
  );
  process.exit(1);
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(__dirname, '..', 'public');

const app = express();
const PORT = Number(process.env.PORT) || 3000;

const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again in a minute.' }
});

const submitLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many complaint submissions, please try again in a minute.' }
});

app.use('/api/transcribe', aiLimiter, transcribeRouter);

app.use(express.json({ limit: '100kb' }));

app.use('/api/extract', aiLimiter, extractRouter);
app.post('/api/complaints', submitLimiter);
app.use('/api/complaints', complaintsRouter);

app.use(express.static(publicDir, { extensions: ['html'] }));

app.get('/gov', (_req, res) => {
  res.sendFile(path.join(publicDir, 'gov.html'));
});

app.use((err, _req, res, _next) => {
  if (err.type === 'entity.too.large' || err.status === 413) {
    return res.status(413).json({ error: 'Payload too large (max 5MB for audio)' });
  }
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'Malformed JSON body' });
  }
  console.error('Server error:', err.message || 'Unknown error');
  return res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`Civic Voice server running on http://localhost:${PORT}`);
});
