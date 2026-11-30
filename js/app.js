import * as DB from './db.js';
import * as Cam from './camera.js';
import { t, getLang, setLang, applyLang } from './i18n.js';
import { pageSize, photoCount } from './layouts.js';
import { render } from './compose.js';

const $ = s => document.querySelector(s);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const clamp = v => Math.min(1, Math.max(0, v));
const S = { mode: 'single', orient: 'portrait', margin: 0, bg: '#ffffff', fit: 'fit', facing: 'user', countdown: true,
  frames: [], frame: null, frameBmp: null, photos: [], adj: [], sel: 0, retake: -1, busy: false, token: 0, slots: [] };
const KEYS = ['mode', 'orient', 'margin', 'bg', 'fit', 'facing', 'countdown'];
const need = () => photoCount(S.mode, S.frame);
const newAdj = () => ({ zoom: 1, dx: 0, dy: 0, fit: 'cover' });

function toast(msg) { const el = $('#toast'); el.textContent = msg; el.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => el.classList.remove('on'), 2600); }
function show(id) { document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id === id)); window.scrollTo(0, 0); }
async function savePrefs() { try { for (const k of KEYS) await DB.setPref(k, S[k]); await DB.setPref('lang', getLang()); } catch (e) { /* private mode: ignore */ } }
async function loadPrefs() { try { for (const k of KEYS) { const v = await DB.getPref(k); if (v !== undefined) S[k] = v; } setLang((await DB.getPref('lang')) || 'ar'); } catch (e) { /* ignore */ } }

/* ---------- Home ---------- */
function syncHome() {
  document.querySelectorAll('#modes button').forEach(b => b.classList.toggle('on', b.dataset.mode === S.mode));
  document.querySelectorAll('#orients button').forEach(b => b.classList.toggle('on', b.dataset.orient === S.orient));
  $('#frameBox').hidden = S.mode !== 'custom';
  $('#cd').checked = S.countdown;
  const box = $('#frames'); box.textContent = '';
  for (const f of S.frames) {
    const row = document.createElement('div'); row.className = 'fr';
    const pick = document.createElement('button'); pick.className = 'pill' + (S.frame && S.frame.id === f.id ? ' on' : ''); pick.textContent = `${f.name} (${f.slots.length})`;
    pick.onclick = () => selectFrame(f);
    const del = document.createElement('button'); del.className = 'pill'; del.textContent = '✕'; del.setAttribute('aria-label', t('del'));
    del.onclick = async () => { await DB.delFrame(f.id); if (S.frame && S.frame.id === f.id) { S.frame = null; S.frameBmp = null; } await loadFrames(); };
    row.append(pick, del); box.append(row);
  }
}
async function loadFrames() { try { S.frames = await DB.allFrames(); } catch (e) { S.frames = []; } syncHome(); }
async function selectFrame(f) {
  S.frame = f; S.frameBmp = await createImageBitmap(f.blob);
  S.orient = S.frameBmp.width > S.frameBmp.height ? 'landscape' : 'portrait'; syncHome(); savePrefs();
}
document.querySelectorAll('#modes button').forEach(b => b.onclick = () => { S.mode = b.dataset.mode; syncHome(); savePrefs(); });
document.querySelectorAll('#orients button').forEach(b => b.onclick = () => { S.orient = b.dataset.orient; syncHome(); savePrefs(); });
$('#cd').onchange = e => { S.countdown = e.target.checked; savePrefs(); };
$('#lang').onclick = () => { setLang(getLang() === 'ar' ? 'en' : 'ar'); applyLang(); syncHome(); updateCount(); renderThumbs(); savePrefs(); };

function clearPhotos() { S.photos.forEach(freePhoto); S.photos = []; }
function freePhoto(p) { if (p) { p.bmp.close(); URL.revokeObjectURL(p.url); } }
function resetSession() { clearPhotos(); S.adj = Array.from({ length: need() }, newAdj); S.sel = 0; S.retake = -1; }

$('#start').onclick = async () => {
  if (S.mode === 'custom' && !S.frame) return toast(t('needFrame'));
  resetSession(); await openCam();
};

/* ---------- Camera ---------- */
function camError(e) {
  const n = e && e.name, m = e && e.message;
  const key = m === 'insecure' ? 'errInsecure' : (n === 'NotAllowedError' || n === 'SecurityError') ? 'errDenied' : 'errNoCam';
  const el = $('#camErr'); el.textContent = t(key); el.hidden = false;
}
async function startStream() { try { await Cam.start(S.facing); $('#camErr').hidden = true; } catch (e) { camError(e); } }
async function openCam() { show('s-cam'); renderThumbs(); updateCount(); await startStream(); }
function leaveCam() { S.token++; Cam.stop(); }
$('#camBack').onclick = () => { leaveCam(); if (S.retake >= 0 && S.photos.filter(Boolean).length >= need()) { goCompose(); } else show('s-home'); };
$('#flip').onclick = async () => { S.facing = S.facing === 'user' ? 'environment' : 'user'; await startStream(); savePrefs(); };

function updateCount() { $('#counter').textContent = `${S.photos.filter(Boolean).length}/${need()}`; }
function renderThumbs() {
  const box = $('#thumbs'); box.textContent = '';
  for (let i = 0; i < need(); i++) {
    const d = document.createElement('div'); d.className = 'th';
    const p = S.photos[i];
    if (!p) d.classList.add('empty');
    else {
      const img = document.createElement('img'); img.src = p.url; d.append(img);
      if (S.retake === i) d.classList.add('rt');
      d.onclick = () => { S.retake = S.retake === i ? -1 : i; renderThumbs(); };   // tap = retake this one
      const x = document.createElement('b'); x.textContent = '✕';
      x.onclick = ev => { ev.stopPropagation(); freePhoto(p); S.photos.splice(i, 1); for (let j = i; j < S.adj.length; j++) S.adj[j] = newAdj(); S.retake = -1; renderThumbs(); updateCount(); };
      d.append(x);
    }
    box.append(d);
  }
}
function flash() { const f = $('#flash'); f.classList.add('on'); requestAnimationFrame(() => requestAnimationFrame(() => f.classList.remove('on'))); }

$('#shutter').onclick = async () => {
  if (S.busy || !Cam.active()) return;
  S.busy = true; const tok = ++S.token, c = $('#count');
  try {
    if (S.countdown) for (let n = 3; n > 0; n--) {
      c.classList.remove('on'); void c.offsetWidth; c.textContent = n; c.classList.add('on');
      await sleep(1000); if (tok !== S.token) return;
    }
    c.classList.remove('on');
    const p = await Cam.capture(S.facing === 'user');
    if (tok !== S.token) return freePhoto(p);
    if (S.retake >= 0) { freePhoto(S.photos[S.retake]); S.photos[S.retake] = p; S.sel = S.retake; S.retake = -1; }
    else if (S.photos.length < need()) S.photos.push(p); else return freePhoto(p);
    flash(); renderThumbs(); updateCount();
    if (S.photos.filter(Boolean).length >= need()) { await sleep(350); goCompose(); }
  } catch (e) { camError(e); } finally { S.busy = false; c.classList.remove('on'); }
};
// Release the camera whenever the app goes to the background.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) Cam.stop(); else if ($('#s-cam').classList.contains('active')) startStream();
});
window.addEventListener('pagehide', () => Cam.stop());

/* ---------- Compose ---------- */
const cstate = () => ({ orient: S.orient, margin: S.margin, bg: S.bg, fit: S.fit, mode: S.mode, frame: S.frame, frameBmp: S.frameBmp, photos: S.photos.map(p => p && p.bmp), adj: S.adj });
let raf = 0;
function draw() {
  if (raf) return;
  raf = requestAnimationFrame(() => {
    raf = 0; const c = $('#preview'), sc = 0.5;
    S.slots = render(c, sc, cstate()).slots;
    const g = c.getContext('2d'); g.save(); g.scale(sc, sc); g.strokeStyle = '#ff375f'; g.lineWidth = 8;
    S.slots.filter(s => s.i === S.sel).forEach(s => g.strokeRect(s.x, s.y, s.w, s.h)); g.restore();
  });
}
function syncComp() {
  const a = S.adj[S.sel] || newAdj();
  $('#selNo').textContent = S.sel + 1; $('#zoom').value = a.zoom; $('#px').value = a.dx; $('#py').value = a.dy; $('#adjFit').value = a.fit;
  $('#margin').value = S.margin; $('#pfit').value = S.fit; $('#bg').value = S.bg; $('#orientSel').value = S.orient;
}
function goCompose() { leaveCam(); if (S.sel >= need()) S.sel = 0; show('s-comp'); syncComp(); draw(); }
const setAdj = (k, v) => { S.adj[S.sel][k] = v; draw(); };
$('#zoom').oninput = e => setAdj('zoom', +e.target.value);
$('#px').oninput = e => setAdj('dx', +e.target.value);
$('#py').oninput = e => setAdj('dy', +e.target.value);
$('#adjFit').onchange = e => setAdj('fit', e.target.value);
$('#resetAdj').onclick = () => { S.adj[S.sel] = newAdj(); syncComp(); draw(); };
$('#margin').oninput = e => { S.margin = +e.target.value; draw(); };
$('#margin').onchange = savePrefs;
$('#pfit').onchange = e => { S.fit = e.target.value; draw(); savePrefs(); };
$('#bg').oninput = e => { S.bg = e.target.value; draw(); };
$('#bg').onchange = savePrefs;
$('#orientSel').onchange = e => { S.orient = e.target.value; draw(); savePrefs(); };
$('#compBack').onclick = () => { clearPhotos(); show('s-home'); };
$('#retake').onclick = async () => { S.retake = S.sel; await openCam(); };
$('#preview').addEventListener('pointerdown', e => {
  const r = e.currentTarget.getBoundingClientRect(), pg = pageSize(S.orient);
  const x = (e.clientX - r.left) / r.width * pg.w, y = (e.clientY - r.top) / r.height * pg.h;
  const s = S.slots.find(s => x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h);
  if (s) { S.sel = s.i; syncComp(); draw(); }
});

// Full-resolution (300 DPI) render, then free the big canvas immediately.
async function exportBlob() {
  const c = document.createElement('canvas'); render(c, 1, cstate());
  const blob = await new Promise(r => c.toBlob(r, $('#fmt').value, 0.95)); c.width = c.height = 0; return blob;
}
$('#save').onclick = async () => {
  const blob = await exportBlob(); if (!blob) return;
  const file = new File([blob], `photobooth-${Date.now()}.${blob.type === 'image/png' ? 'png' : 'jpg'}`, { type: blob.type });
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file] });   // iOS share sheet: Save Image / Save to Files
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); }
  } catch (e) { if (e.name !== 'AbortError') toast(String(e.message || e)); }
};
let printUrl = '';
$('#print').onclick = async () => {
  const blob = await exportBlob(); if (!blob) return;
  if (printUrl) URL.revokeObjectURL(printUrl);
  printUrl = URL.createObjectURL(blob);
  const img = $('#printImg'); img.src = printUrl; try { await img.decode(); } catch (e) { /* ignore */ }
  const pg = S.orient === 'landscape' ? '150mm 100mm' : '100mm 150mm';
  $('#pageStyle').textContent = `@page{size:${pg};margin:0}`;
  window.print();
};

/* ---------- Frame editor ---------- */
let ed = null;
$('#frameFile').onchange = async e => {
  const file = e.target.files[0]; e.target.value = ''; if (!file) return;
  try { const bmp = await createImageBitmap(file); ed = { blob: file, bmp, slots: [], start: null, cur: null }; }
  catch (err) { return toast(t('badPng')); }
  $('#frameName').value = file.name.replace(/\.[^.]+$/, ''); $('#above').checked = true;
  show('s-edit'); sizeEditor(); drawEditor();
};
function sizeEditor() {
  const c = $('#edCanvas'), ar = ed.bmp.height / ed.bmp.width;
  let w = Math.min(innerWidth - 32, 520), h = w * ar; const maxH = innerHeight * 0.5;
  if (h > maxH) { h = maxH; w = h / ar; }
  c.style.width = w + 'px'; c.style.height = h + 'px'; c.width = Math.round(w * 2); c.height = Math.round(h * 2);
}
function drawEditor() {
  const c = $('#edCanvas'), g = c.getContext('2d'), W = c.width, H = c.height;
  g.clearRect(0, 0, W, H); g.drawImage(ed.bmp, 0, 0, W, H);
  const box = (s, i) => { g.fillStyle = 'rgba(255,55,95,.28)'; g.strokeStyle = '#ff375f'; g.lineWidth = 3; g.fillRect(s.x * W, s.y * H, s.w * W, s.h * H); g.strokeRect(s.x * W, s.y * H, s.w * W, s.h * H);
    if (i !== undefined) { g.fillStyle = '#fff'; g.font = 'bold 28px sans-serif'; g.fillText(i + 1, s.x * W + 8, s.y * H + 30); } };
  ed.slots.forEach(box); if (ed.cur) box(ed.cur);
}
const ec = $('#edCanvas');
const pt = e => { const r = ec.getBoundingClientRect(); return { x: clamp((e.clientX - r.left) / r.width), y: clamp((e.clientY - r.top) / r.height) }; };
const rectOf = (a, b) => ({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) });
ec.onpointerdown = e => { ec.setPointerCapture(e.pointerId); ed.start = pt(e); ed.cur = rectOf(ed.start, ed.start); drawEditor(); };
ec.onpointermove = e => { if (!ed || !ed.start) return; ed.cur = rectOf(ed.start, pt(e)); drawEditor(); };
ec.onpointerup = () => { if (ed.cur && ed.cur.w > 0.03 && ed.cur.h > 0.03) ed.slots.push(ed.cur); ed.start = null; ed.cur = null; drawEditor(); };
$('#edUndo').onclick = () => { ed.slots.pop(); drawEditor(); };
$('#edClear').onclick = () => { ed.slots = []; drawEditor(); };
$('#edCancel').onclick = () => { if (ed) ed.bmp.close(); ed = null; show('s-home'); };
$('#edSave').onclick = async () => {
  if (!ed.slots.length) return toast(t('needSlots'));
  const rec = { name: $('#frameName').value.trim() || 'Frame', blob: ed.blob, slots: ed.slots, above: $('#above').checked, w: ed.bmp.width, h: ed.bmp.height };
  const id = await DB.putFrame(rec); rec.id = id; ed.bmp.close(); ed = null;
  await loadFrames(); await selectFrame(rec); show('s-home'); toast(t('saved'));
};

/* ---------- Init ---------- */
(async function init() {
  await loadPrefs(); applyLang(); await loadFrames(); syncHome();
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
