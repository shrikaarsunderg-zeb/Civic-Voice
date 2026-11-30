import fs from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { transcribeAudio } from '../server/services/ai.js';

const TEST_PORT = 3456;
const BASE_URL = `http://127.0.0.1:${TEST_PORT}`;

async function startTestServer() {
  const srv = spawn('node', ['server/index.js'], {
    env: { ...process.env, PORT: String(TEST_PORT), GROQ_API_KEY: process.env.GROQ_API_KEY || 'test_key' },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Server start timeout')), 5000);
    srv.stdout.on('data', (chunk) => {
      if (chunk.toString().includes('running on')) {
        clearTimeout(timeout);
        resolve();
      }
    });
    srv.stderr.on('data', (chunk) => {
      const text = chunk.toString();
      if (text.includes('Error')) {
        clearTimeout(timeout);
        reject(new Error(text));
      }
    });
  });

  return srv;
}

test('POST /api/transcribe without a language returns 400', async () => {
  const srv = await startTestServer();
  try {
    const res = await fetch(`${BASE_URL}/api/transcribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'audio/webm' },
      body: Buffer.from('fake-audio-bytes')
    });
    assert.equal(res.status, 400);
    const data = await res.json();
    assert.match(data.error, /language/i);
  } finally {
    srv.kill();
  }
});

test('POST /api/extract with invalid language code "xx" returns 400', async () => {
  const srv = await startTestServer();
  try {
    const res = await fetch(`${BASE_URL}/api/extract`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transcript: 'Water pipe is broken', language: 'xx' })
    });
    assert.equal(res.status, 400);
    const data = await res.json();
    assert.match(data.error, /language/i);
  } finally {
    srv.kill();
  }
});

test('Whisper request body always contains a language field', async () => {
  const originalFetch = globalThis.fetch;
  const originalKey = process.env.GROQ_API_KEY;
  process.env.GROQ_API_KEY = 'test_key';

  let capturedBody = null;
  globalThis.fetch = async (_url, options) => {
    capturedBody = options.body;
    return new Response(JSON.stringify({ text: 'Test transcript' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  };

  try {
    const result = await transcribeAudio(Buffer.from('audio-bytes'), 'audio/webm', 'te-IN');
    assert.equal(result.transcript, 'Test transcript');
    assert.ok(capturedBody instanceof FormData, 'Expected FormData body');
    assert.equal(capturedBody.get('language'), 'te');
    assert.equal(capturedBody.get('model'), 'whisper-large-v3');
    assert.equal(capturedBody.get('response_format'), 'json');
  } finally {
    globalThis.fetch = originalFetch;
    if (originalKey === undefined) {
      delete process.env.GROQ_API_KEY;
    } else {
      process.env.GROQ_API_KEY = originalKey;
    }
  }
});

test('POST /api/complaints returns VC-2026-NNNNNN trackingId', async () => {
  const dataPath = path.resolve('server/data/complaints.json');
  const backup = await fs.readFile(dataPath, 'utf8');
  const srv = await startTestServer();
  try {
    const res = await fetch(`${BASE_URL}/api/complaints`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        originalTranscript: 'Street light is not working',
        category: 'Electricity',
        department: 'Electricity Board',
        location: 'MG Road',
        description: 'The street light on MG Road is not functioning.',
        englishSummary: 'Street light outage on MG Road.',
        urgency: 'medium',
        missingFields: [],
        citizenName: 'Ravi',
        contact: '9876543210',
        language: 'en-IN'
      })
    });
    assert.equal(res.status, 201);
    const data = await res.json();
    assert.match(data.trackingId, /^VC-2026-\d{6}$/);
    assert.equal(data.status, 'received');
  } finally {
    srv.kill();
    await fs.writeFile(dataPath, backup, 'utf8');
  }
});
