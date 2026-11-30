let stream = null;
const video = () => document.getElementById('video');
export const active = () => !!stream;

export async function start(facing) {
  stop();
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('insecure');
  const v1 = { facingMode: { ideal: facing }, width: { ideal: 1920 }, height: { ideal: 1080 } };
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: v1 }); }
  catch (e) {
    if (e.name !== 'OverconstrainedError' && e.name !== 'ConstraintNotSatisfiedError') throw e;
    stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: true });
  }
  const v = video();
  v.classList.toggle('mirror', facing === 'user');
  v.srcObject = stream;
  await v.play();
}

// Releases the camera (turns off the indicator, saves battery/heat).
export function stop() {
  if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; }
  const v = video(); if (v) v.srcObject = null;
}

export async function capture(mirror) {
  const v = video(), w = v.videoWidth, h = v.videoHeight;
  if (!w || !stream) throw new Error('nocam');
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  if (mirror) { g.translate(w, 0); g.scale(-1, 1); }       // match the mirrored selfie preview
  g.drawImage(v, 0, 0, w, h);
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.92));
  c.width = c.height = 0;
  return { bmp: await createImageBitmap(blob), url: URL.createObjectURL(blob) };
}
