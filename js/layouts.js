// Pure layout math (no DOM) so it can be unit-tested. Print size: 10x15 cm at 300 DPI.
export const pageSize = o => (o === 'landscape' ? { w: 1772, h: 1181 } : { w: 1181, h: 1772 });

export function photoCount(mode, frame) {
  return { single: 1, strip3: 3, strip4: 4, grid: 4 }[mode] ?? (frame ? frame.slots.length : 0);
}

export function innerRect(page, marginPct) {
  const m = Math.round(Math.min(page.w, page.h) * marginPct / 100);
  return { x: m, y: m, w: page.w - 2 * m, h: page.h - 2 * m };
}

// Slots carry `i`, the index of the photo shown there (strips repeat photos, like a real booth).
export function builtinSlots(mode, r, orient) {
  const gap = Math.round(Math.min(r.w, r.h) * 0.03);
  const grid = (cols, rows, idx) => {
    const w = (r.w - gap * (cols - 1)) / cols, h = (r.h - gap * (rows - 1)) / rows, out = [];
    for (let row = 0; row < rows; row++) for (let c = 0; c < cols; c++)
      out.push({ x: r.x + c * (w + gap), y: r.y + row * (h + gap), w, h, i: idx(row, c) });
    return out;
  };
  if (mode === 'single') return grid(1, 1, () => 0);
  if (mode === 'grid') return grid(2, 2, (row, c) => row * 2 + c);
  const n = mode === 'strip3' ? 3 : 4;
  return orient === 'landscape' ? grid(n, 2, (row, c) => c) : grid(2, n, row => row);
}

// 'fit' = contain, 'fill' = cover
export function fitRect(sw, sh, box, mode) {
  const s = mode === 'fill' ? Math.max(box.w / sw, box.h / sh) : Math.min(box.w / sw, box.h / sh);
  const w = sw * s, h = sh * s;
  return { x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, w, h };
}

// Frame slots are stored normalized (0..1) relative to the frame image.
export const customSlots = (frame, fr) =>
  frame.slots.map((s, i) => ({ x: fr.x + s.x * fr.w, y: fr.y + s.y * fr.h, w: s.w * fr.w, h: s.h * fr.h, i }));

// Where to draw a photo inside a slot. Never stretches: one uniform scale.
export function photoDraw(bw, bh, slot, adj) {
  const base = adj.fit === 'contain' ? Math.min(slot.w / bw, slot.h / bh) : Math.max(slot.w / bw, slot.h / bh);
  const s = base * adj.zoom, w = bw * s, h = bh * s;
  return { x: slot.x + (slot.w - w) / 2 + adj.dx * slot.w, y: slot.y + (slot.h - h) / 2 + adj.dy * slot.h, w, h };
}
