import express from 'express';
import { transcribeAudio } from '../services/ai.js';

const router = express.Router();

const LANGUAGE_RE = /^[a-z]{2}-[A-Z]{2}$/;

router.post(
  '/',
  express.raw({ type: '*/*', limit: '5mb' }),
  async (req, res, next) => {
    try {
      const contentType = (req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
      if (!contentType.startsWith('audio/')) {
        return res.status(400).json({ error: 'Content-Type must be audio/*' });
      }

      if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
        return res.status(400).json({ error: 'Audio body is required and cannot be empty' });
      }

      const language = typeof req.query.language === 'string' ? req.query.language.trim() : '';

      if (!language || !LANGUAGE_RE.test(language)) {
        return res.status(400).json({ error: 'language query parameter is required and must match xx-XX format (e.g., hi-IN)' });
      }

      const result = await transcribeAudio(req.body, contentType, language);
      return res.json({ transcript: result.transcript });
    } catch (err) {
      if (err.isAIError) {
        console.error('Transcription AI error:', err.message);
        return res.status(502).json({ error: 'AI service unavailable. Please try again.' });
      }
      return next(err);
    }
  }
);

export default router;
