function waitForRequest(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

export async function openStorage() {
  const request = indexedDB.open('cyoa-engine', 1)
  request.onupgradeneeded = () => request.result.createObjectStore('session')
  const database = await waitForRequest(request)
  return {
    read: () => waitForRequest(database.transaction('session').objectStore('session').get('current')),
    write: session => new Promise((resolve, reject) => {
      const transaction = database.transaction('session', 'readwrite')
      transaction.oncomplete = resolve
      transaction.onabort = () => reject(transaction.error)
      transaction.objectStore('session').put(session, 'current')
    }),
  }
}
