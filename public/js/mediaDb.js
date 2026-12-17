const DB_NAME = 'isitube_media_db';
const DB_VERSION = 1;
const STORE_NAME = 'videos';

function openMediaDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not supported in this browser.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Failed to open IndexedDB.'));
  });
}

export async function saveVideoFile(videoId, fileOrBlob) {
  if (!videoId || !fileOrBlob || typeof indexedDB === 'undefined') return;
  const db = await openMediaDb();
  try {
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const objectStore = tx.objectStore(STORE_NAME);
      objectStore.put({
        id: videoId,
        blob: fileOrBlob,
        name: fileOrBlob.name || '',
        type: fileOrBlob.type || '',
        savedAt: Date.now()
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('Failed to save video file.'));
      tx.onabort = () => reject(tx.error || new Error('IndexedDB transaction aborted.'));
    });
  } finally {
    db.close();
  }
}

export async function getAllVideoFiles() {
  if (typeof indexedDB === 'undefined') return [];
  const db = await openMediaDb();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const objectStore = tx.objectStore(STORE_NAME);
      const req = objectStore.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error || new Error('Failed to read video files.'));
    });
  } finally {
    db.close();
  }
}

export async function deleteVideoFile(videoId) {
  if (!videoId || typeof indexedDB === 'undefined') return;
  const db = await openMediaDb();
  try {
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const objectStore = tx.objectStore(STORE_NAME);
      objectStore.delete(videoId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('Failed to delete video file.'));
      tx.onabort = () => reject(tx.error || new Error('IndexedDB delete transaction aborted.'));
    });
  } finally {
    db.close();
  }
}
