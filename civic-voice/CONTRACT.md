# API Contract

```
POST /api/transcribe?language=hi-IN
  Body: raw audio, Content-Type audio/webm or audio/mp4. Max 5MB.
  Response 200: { "transcript": "string" }

POST /api/extract
  Body: { "transcript": "string, max 3000 chars", "language": "hi-IN" }
  Response 200: {
    "originalTranscript": "string",
    "category": "Roads | Water | Electricity | Sanitation | Other",
    "department": "string",
    "location": "string, may be empty",
    "description": "formal English complaint, see AI rules",
    "englishSummary": "one sentence",
    "urgency": "low | medium | high",
    "missingFields": ["location", "citizenName", "contact"]
  }

POST /api/complaints
  Body: the extract fields plus "citizenName", "contact", "language".
  Response 201: { "trackingId": "CMP-2026-000012", "status": "received" }

GET /api/complaints           → array of all complaints
GET /api/complaints/:id       → one complaint, or 404 with { "error": "Complaint not found" }
```
