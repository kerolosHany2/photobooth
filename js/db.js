// Tiny IndexedDB wrapper: 'frames' (custom PNG frames + slot configs) and 'prefs' (key/value).
let dbp;
const open = () => dbp || (dbp = new Promise((res, rej) => {
  const r = indexedDB.open('photobooth', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('frames', { keyPath: 'id', autoIncrement: true }); r.result.createObjectStore('prefs'); };
  r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
}));
const tx = async (store, mode, fn) => {
  const d = await open();
  return new Promise((res, rej) => {
    const t = d.transaction(store, mode), rq = fn(t.objectStore(store));
    t.oncomplete = () => res(rq && rq.result); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
  });
};
export const allFrames = () => tx('frames', 'readonly', s => s.getAll());
export const putFrame = f => tx('frames', 'readwrite', s => s.put(f));
export const delFrame = id => tx('frames', 'readwrite', s => s.delete(id));
export const getPref = k => tx('prefs', 'readonly', s => s.get(k));
export const setPref = (k, v) => tx('prefs', 'readwrite', s => s.put(v, k));
