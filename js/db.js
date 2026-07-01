(() => {
  const DB_NAME = "historico-policial-db";
  const DB_VERSION = 1;
  const HISTORY_STORE = "histories";
  const SETTINGS_STORE = "settings";

  function openDB() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;

        if (!db.objectStoreNames.contains(HISTORY_STORE)) {
          const store = db.createObjectStore(HISTORY_STORE, { keyPath: "id", autoIncrement: true });
          store.createIndex("createdAt", "createdAt");
        }

        if (!db.objectStoreNames.contains(SETTINGS_STORE)) {
          db.createObjectStore(SETTINGS_STORE, { keyPath: "key" });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async function withStore(storeName, mode, action) {
    const db = await openDB();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, mode);
      const store = transaction.objectStore(storeName);
      const request = action(store);

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
      transaction.oncomplete = () => db.close();
    });
  }

  window.PoliceDB = {
    addHistory(history) {
      return withStore(HISTORY_STORE, "readwrite", store => store.add(history));
    },

    getHistories() {
      return withStore(HISTORY_STORE, "readonly", store => store.getAll());
    },

    deleteHistory(id) {
      return withStore(HISTORY_STORE, "readwrite", store => store.delete(id));
    },

    clearHistories() {
      return withStore(HISTORY_STORE, "readwrite", store => store.clear());
    },

    setSetting(key, value) {
      return withStore(SETTINGS_STORE, "readwrite", store => store.put({ key, value }));
    },

    async getSetting(key) {
      const result = await withStore(SETTINGS_STORE, "readonly", store => store.get(key));
      return result?.value ?? null;
    },

    deleteSetting(key) {
      return withStore(SETTINGS_STORE, "readwrite", store => store.delete(key));
    }
  };
})();
