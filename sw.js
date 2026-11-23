/* Service worker "pass-through": SENGAJA tidak menyimpan cache apa pun, jadi
   peserta selalu dapat versi terbaru. Fungsinya cuma supaya browser
   menganggap Ruang Belajar bisa dipasang sebagai aplikasi. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  if (e.request.mode === "navigate") e.respondWith(fetch(e.request));
});
