/** IndexedDB persistence with localStorage fallback (private mode / older browsers). */
const DB_NAME = 'modern-go-arena';
const DB_VERSION = 1;
const STORE = 'records';

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDb(): Promise<IDBDatabase | null> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') return resolve(null);
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
  });
  return dbPromise;
}

function lsKey(key: string): string {
  return `mga:${key}`;
}

export async function dbGet<T>(key: string): Promise<T | undefined> {
  const db = await openDb();
  if (!db) {
    try {
      const raw = localStorage.getItem(lsKey(key));
      return raw ? (JSON.parse(raw) as T) : undefined;
    } catch {
      return undefined;
    }
  }
  return new Promise((resolve) => {
    const tx = db.transaction(STORE, 'readonly');
    const req = tx.objectStore(STORE).get(key);
    req.onsuccess = () => resolve(req.result as T | undefined);
    req.onerror = () => resolve(undefined);
  });
}

export async function dbSet(key: string, value: unknown): Promise<void> {
  const db = await openDb();
  if (!db) {
    try {
      localStorage.setItem(lsKey(key), JSON.stringify(value));
    } catch {
      /* quota/full private mode: keep in memory */
    }
    return;
  }
  await new Promise<void>((resolve) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

export async function dbDelete(key: string): Promise<void> {
  const db = await openDb();
  if (!db) {
    localStorage.removeItem(lsKey(key));
    return;
  }
  await new Promise<void>((resolve) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

export async function dbList<T>(prefix: string): Promise<Array<{ key: string; value: T }>> {
  const db = await openDb();
  const out: Array<{ key: string; value: T }> = [];
  if (!db) {
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key?.startsWith(lsKey(prefix))) out.push({ key: key.slice(lsKey(prefix).length), value: JSON.parse(localStorage.getItem(key) ?? 'null') as T });
      }
    } catch { /* ignore */ }
    return out;
  }
  return new Promise((resolve) => {
    const tx = db.transaction(STORE, 'readonly');
    const req = tx.objectStore(STORE).openCursor();
    req.onsuccess = () => {
      const cursor = req.result;
      if (!cursor) return resolve(out);
      if (typeof cursor.key === 'string' && cursor.key.startsWith(prefix)) {
        out.push({ key: cursor.key.slice(prefix.length), value: cursor.value as T });
      }
      cursor.continue();
    };
    req.onerror = () => resolve(out);
  });
}

/** Serialize typed arrays for structured-clone-unfriendly fallback paths. */
export function encodeBoard(board: Int8Array): number[] {
  return Array.from(board);
}

export function decodeBoard(data: number[] | Int8Array): Int8Array {
  return data instanceof Int8Array ? data : Int8Array.from(data);
}
