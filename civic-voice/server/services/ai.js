const WHISPER_MODEL = 'whisper-large-v3';
const LLM_MODEL = 'openai/gpt-oss-120b';

const GROQ_TRANSCRIBE_URL = 'https://api.groq.com/openai/v1/audio/transcriptions';
const GROQ_CHAT_URL = 'https://api.groq.com/openai/v1/chat/completions';

const ALLOWED_CATEGORIES = new Set(['Roads', 'Water', 'Electricity', 'Sanitation', 'Other']);
const ALLOWED_URGENCIES = new Set(['low', 'medium', 'high']);

const SYSTEM_PROMPT = `You are an assistant that converts a citizen's spoken civic complaint in an Indian language (possibly with English words mixed in) into a structured formal English complaint for a government portal.

Output ONLY a valid JSON object with these exact keys and no other text:
{
  "originalTranscript": "string",
  "category": "Roads | Water | Electricity | Sanitation | Other",
  "department": "string",
  "location": "string",
  "description": "string",
  "englishSummary": "string",
  "urgency": "low | medium | high",
  "missingFields": ["location", "citizenName", "contact"]
}

Rules:
- originalTranscript: copy the input transcript exactly.
- description: a formal English complaint in the third person, 2 to 4 sentences. Clear, specific, serious, in formal civic language. State the impact on the citizen and neighbours only where the citizen described it.
- Do NOT invent facts. Do not add injuries, deaths, dates, names, locations, durations, or numbers the citizen did not say.
- Example: if the citizen says "a pipe burst near my house", write that a water pipe burst near the citizen's residence and that urgent attention is requested. A likely consequence (for example water wastage or road flooding) may be mentioned only as a clearly stated possibility, such as "may cause", never as a confirmed fact.
- Show seriousness through wording such as "urgent attention is requested", not through invented details.
- location: only if the citizen named a place. Otherwise "".
- category: pick from Roads, Water, Electricity, Sanitation, Other. Use "Other" if unclear.
- department: appropriate municipal/government department name (e.g., "Public Works Department", "Water Supply Department", "Electricity Board", "Sanitation Department", "General Administration").
- urgency: "high" for danger to life, health, or safety (exposed wires, burst water mains causing flooding, sewage in drinking water). "medium" for disruption of daily life. "low" otherwise.
- englishSummary: one concise sentence summarizing the complaint.
- missingFields: array containing any of "location", "citizenName", "contact" that are empty.`;

function aiError(message) {
  const err = new Error(message);
  err.isAIError = true;
  return err;
}

function extensionForMime(mimeType) {
  if (mimeType.includes('mp4')) return 'audio.mp4';
  if (mimeType.includes('ogg')) return 'audio.ogg';
  if (mimeType.includes('wav')) return 'audio.wav';
  if (mimeType.includes('mpeg') || mimeType.includes('mp3')) return 'audio.mp3';
  return 'audio.webm';
}

export async function transcribeAudio(audioBuffer, mimeType, language) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw aiError('Missing API configuration');
  }

  if (typeof language !== 'string' || !/^[a-z]{2}-[A-Z]{2}$/.test(language.trim())) {
    throw aiError('Valid language code is required for transcription');
  }

  const langCode = language.trim().slice(0, 2).toLowerCase();
  const formData = new FormData();
  const blob = new Blob([audioBuffer], { type: mimeType || 'audio/webm' });
  formData.append('file', blob, extensionForMime(mimeType || 'audio/webm'));
  formData.append('model', WHISPER_MODEL);
  formData.append('language', langCode);
  formData.append('response_format', 'json');

  let response;
  try {
    response = await fetch(GROQ_TRANSCRIBE_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`
      },
      body: formData
    });
  } catch (err) {
    throw aiError(`Network error calling transcription service: ${err.message}`);
  }

  if (!response.ok) {
    throw aiError(`Transcription service returned status ${response.status}`);
  }

  let data;
  try {
    data = await response.json();
  } catch {
    throw aiError('Invalid JSON from transcription service');
  }

  if (!data || typeof data.text !== 'string') {
    throw aiError('Missing transcript text in response');
  }

  return { transcript: data.text.trim() };
}

function normalizeExtracted(parsed, originalTranscript) {
  if (!parsed || typeof parsed !== 'object') {
    throw aiError('Parsed extraction is not an object');
  }

  const requiredKeys = ['category', 'department', 'description', 'englishSummary', 'urgency'];
  for (const key of requiredKeys) {
    if (typeof parsed[key] !== 'string' || parsed[key].trim().length === 0) {
      throw aiError(`Missing or empty required key: ${key}`);
    }
  }

  const rawCategory = parsed.category.trim();
  const category = ALLOWED_CATEGORIES.has(rawCategory) ? rawCategory : 'Other';

  const rawUrgency = parsed.urgency.trim().toLowerCase();
  const urgency = ALLOWED_URGENCIES.has(rawUrgency) ? rawUrgency : 'medium';

  const department = parsed.department.trim();
  const location = typeof parsed.location === 'string' ? parsed.location.trim() : '';
  const description = parsed.description.trim();
  const englishSummary = parsed.englishSummary.trim();

  const missingFields = [];
  if (!location) missingFields.push('location');
  missingFields.push('citizenName', 'contact');

  return {
    originalTranscript,
    category,
    department,
    location,
    description,
    englishSummary,
    urgency,
    missingFields
  };
}

export async function extractComplaint(transcript, language) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw aiError('Missing API configuration');
  }

  let response;
  try {
    response = await fetch(GROQ_CHAT_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: LLM_MODEL,
        temperature: 0,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          {
            role: 'user',
            content: `Language: ${language}\nCitizen complaint transcript:\n${transcript}`
          }
        ]
      })
    });
  } catch (err) {
    throw aiError(`Network error calling extraction service: ${err.message}`);
  }

  if (!response.ok) {
    throw aiError(`Extraction service returned status ${response.status}`);
  }

  let data;
  try {
    data = await response.json();
  } catch {
    throw aiError('Invalid JSON from extraction service');
  }

  const content = data?.choices?.[0]?.message?.content;
  if (typeof content !== 'string' || !content.trim()) {
    throw aiError('Empty completion from extraction service');
  }

  let parsed;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw aiError('Model output was not valid JSON');
  }

  return normalizeExtracted(parsed, transcript);
}
