# Civic Voice – Voice Complaint Register

A mobile-first voice complaint app where citizens speak a complaint in an Indian language, the app transcribes it, converts it into a formal English complaint, and submits it to a demo monitoring portal.

## Setup

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Add your `GROQ_API_KEY` to `.env`.
3. Install dependencies:
   ```bash
   npm install
   ```
4. Start the server:
   ```bash
   npm start
   ```
5. Open http://localhost:3000 (citizen app) and http://localhost:3000/gov (demo government portal).

## Quick Test List

- Record a Hindi sentence and confirm the transcript appears.
- Confirm the review form fills from the extract response.
- Submit and confirm the reference number appears.
- Confirm the complaint shows on `/gov`.
- Confirm Odia (`or-IN`) shows the typing-only message.
- Confirm `/api/extract` returns `400` for an empty transcript.
