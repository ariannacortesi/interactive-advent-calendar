// Auth tokens are stored in IndexedDB, never game state or quiz solutions.
export const tokenStorage = {
  async database() {
    return new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('christmas-session', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('session');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  },
  async getItem(key: string) {
    const db = await this.database();
    return new Promise<string | null>((resolve, reject) => {
      const request = db.transaction('session').objectStore('session').get(key);
      request.onsuccess = () => { resolve(request.result ?? null); db.close(); };
      request.onerror = () => { reject(request.error); db.close(); };
    });
  },
  async setItem(key: string, value: string) { await this.write(key, value); },
  async removeItem(key: string) { await this.write(key); },
  async write(key: string, value?: string) {
    const db = await this.database();
    return new Promise<void>((resolve, reject) => {
      const tx = db.transaction('session', 'readwrite');
      if (value === undefined) tx.objectStore('session').delete(key); else tx.objectStore('session').put(value, key);
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => { db.close(); reject(tx.error); };
    });
  },
};

