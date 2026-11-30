export const LANGUAGES = [
  { code: 'hi-IN', native: 'हिन्दी', english: 'Hindi', typingOnly: false },
  { code: 'te-IN', native: 'తెలుగు', english: 'Telugu', typingOnly: false },
  { code: 'ta-IN', native: 'தமிழ்', english: 'Tamil', typingOnly: false },
  { code: 'kn-IN', native: 'ಕನ್ನಡ', english: 'Kannada', typingOnly: false },
  { code: 'ml-IN', native: 'മലയാളം', english: 'Malayalam', typingOnly: false },
  { code: 'mr-IN', native: 'मराठी', english: 'Marathi', typingOnly: false },
  { code: 'bn-IN', native: 'বাংলা', english: 'Bengali', typingOnly: false },
  { code: 'gu-IN', native: 'ગુજરાતી', english: 'Gujarati', typingOnly: false },
  { code: 'pa-IN', native: 'ਪੰਜਾਬੀ', english: 'Punjabi', typingOnly: false },
  { code: 'ur-IN', native: 'اردو', english: 'Urdu', typingOnly: false },
  { code: 'en-IN', native: 'English', english: 'English', typingOnly: false },
  { code: 'or-IN', native: 'ଓଡ଼ିଆ', english: 'Odia', typingOnly: true }
];

const LANG_STORAGE_KEY = 'jan_sunwai_language';

export function isValidLanguage(code) {
  return typeof code === 'string' && LANGUAGES.some((l) => l.code === code);
}

export function getSelectedLanguage() {
  const saved = localStorage.getItem(LANG_STORAGE_KEY);
  return isValidLanguage(saved) ? saved : null;
}

export function setSelectedLanguage(code) {
  if (!isValidLanguage(code)) return;
  localStorage.setItem(LANG_STORAGE_KEY, code);
  sessionStorage.setItem('complaintLanguage', code);
}

export function getLanguageInfo(code) {
  return LANGUAGES.find((l) => l.code === code) || null;
}

export function getLanguageLabel(code) {
  const info = getLanguageInfo(code);
  if (!info) return 'Language';
  // Avoid "English English" when native and english names are the same
  return info.native === info.english ? info.english : `${info.native} ${info.english}`;
}

export async function apiExtract(transcript, language) {
  const res = await fetch('/api/extract', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ transcript, language })
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Failed to generate complaint');
  }
  return data;
}

export async function apiSubmitComplaint(payload) {
  const res = await fetch('/api/complaints', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Failed to submit complaint');
  }
  return data;
}

export async function apiGetComplaint(trackingId) {
  const res = await fetch(`/api/complaints/${encodeURIComponent(trackingId)}`);
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Complaint not found');
  }
  return data;
}

export async function apiListComplaints() {
  const res = await fetch('/api/complaints');
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Failed to load complaints');
  }
  return data;
}
