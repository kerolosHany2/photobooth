import { pageSize, innerRect, builtinSlots, fitRect, customSlots, photoDraw } from './layouts.js';

// Renders the composition at `scale` x print resolution (1 = full 300 DPI). Returns the slots for hit-testing.
export function render(canvas, scale, st) {
  const page = pageSize(st.orient);
  canvas.width = Math.round(page.w * scale);
  canvas.height = Math.round(page.h * scale);
  const g = canvas.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.save(); g.scale(scale, scale);
  g.fillStyle = '#fff'; g.fillRect(0, 0, page.w, page.h);       // white page margins
  const inner = innerRect(page, st.margin);
  g.beginPath(); g.rect(inner.x, inner.y, inner.w, inner.h); g.clip();
  g.fillStyle = st.bg; g.fillRect(inner.x, inner.y, inner.w, inner.h);
  const custom = st.mode === 'custom' && st.frame && st.frameBmp;
  let slots, fr;
  if (custom) { fr = fitRect(st.frameBmp.width, st.frameBmp.height, inner, st.fit); slots = customSlots(st.frame, fr); }
  else slots = builtinSlots(st.mode, inner, st.orient);
  const above = custom && st.frame.above !== false;
  if (custom && !above) g.drawImage(st.frameBmp, fr.x, fr.y, fr.w, fr.h);
  for (const s of slots) {
    const bmp = st.photos[s.i];
    g.save(); g.beginPath(); g.rect(s.x, s.y, s.w, s.h); g.clip();
    if (bmp) { const d = photoDraw(bmp.width, bmp.height, s, st.adj[s.i]); g.drawImage(bmp, d.x, d.y, d.w, d.h); }
    else { g.fillStyle = '#2a2a2e'; g.fillRect(s.x, s.y, s.w, s.h); }
    g.restore();
  }
  if (above) g.drawImage(st.frameBmp, fr.x, fr.y, fr.w, fr.h);   // untouched transparent overlay
  g.restore();
  return { slots };
}
