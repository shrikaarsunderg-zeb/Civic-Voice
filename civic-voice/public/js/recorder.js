let mediaRecorder = null;
let audioChunks = [];
let activeStream = null;
let selectedMimeType = 'audio/webm';
let audioCtx = null;
let analyser = null;
let rafId = null;

function pickMimeType() {
  if (typeof MediaRecorder === 'undefined') return null;
  const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'];
  for (const type of candidates) {
    if (MediaRecorder.isTypeSupported(type)) {
      return type;
    }
  }
  return '';
}

export async function startRecording(onLevel) {
  if (typeof MediaRecorder === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    throw new Error('Voice recording is not supported in this browser.');
  }

  activeStream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const mime = pickMimeType();
  const options = mime ? { mimeType: mime } : undefined;
  mediaRecorder = new MediaRecorder(activeStream, options);
  selectedMimeType = mediaRecorder.mimeType || mime || 'audio/webm';
  audioChunks = [];

  mediaRecorder.addEventListener('dataavailable', (event) => {
    if (event.data && event.data.size > 0) {
      audioChunks.push(event.data);
    }
  });

  if (typeof onLevel === 'function' && (window.AudioContext || window.webkitAudioContext)) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    audioCtx = new Ctx();
    const source = audioCtx.createMediaStreamSource(activeStream);
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 64;
    source.connect(analyser);
    const dataArray = new Uint8Array(analyser.frequencyBinCount);

    const tick = () => {
      if (!analyser) return;
      analyser.getByteFrequencyData(dataArray);
      let sum = 0;
      for (let i = 0; i < dataArray.length; i += 1) {
        sum += dataArray[i];
      }
      const avg = sum / (dataArray.length * 255);
      onLevel(Math.min(1, avg * 2.2), dataArray);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
  }

  mediaRecorder.start();
}

export function stopRecording() {
  return new Promise((resolve, reject) => {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (audioCtx) {
      audioCtx.close().catch(() => {});
      audioCtx = null;
      analyser = null;
    }

    if (!mediaRecorder || mediaRecorder.state === 'inactive') {
      reject(new Error('Recorder is not active'));
      return;
    }

    mediaRecorder.addEventListener(
      'stop',
      () => {
        const cleanMime = selectedMimeType.split(';')[0] || 'audio/webm';
        const blob = new Blob(audioChunks, { type: cleanMime });
        if (activeStream) {
          activeStream.getTracks().forEach((t) => t.stop());
          activeStream = null;
        }
        resolve({ blob, mimeType: cleanMime });
      },
      { once: true }
    );

    mediaRecorder.stop();
  });
}
