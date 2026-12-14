/* Service worker Ahlan Akademi.
   - Halaman (navigasi): SENGAJA tidak di-cache, supaya peserta selalu dapat versi terbaru.
   - Gambar cover dari Supabase Storage (folder covers): di-cache 7 hari di perangkat,
     supaya peserta yang kembali tidak mengunduh ulang gambar yang sama (hemat egress).
     Kalau cover diganti dengan nama file yang sama, versi lama bisa tampil maksimal 7 hari;
     pakai nama file baru atau tambahkan ?v=2 di alamat gambar supaya langsung berganti. */
const CACHE_COVER = "covers-v1";
const UMUR_MS = 7 * 24 * 60 * 60 * 1000;
const MAKS_ITEM = 120;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      const nama = await caches.keys();
      await Promise.all(nama.filter((n) => n.startsWith("covers-") && n !== CACHE_COVER).map((n) => caches.delete(n)));
      await self.clients.claim();
    })()
  )
);

async function coverDariCache(req) {
  const cache = await caches.open(CACHE_COVER);
  const hit = await cache.match(req.url);
  if (hit) {
    const waktu = Number(hit.headers.get("x-sw-cached-at") || 0);
    if (waktu && Date.now() - waktu < UMUR_MS) return hit;
  }
  try {
    const res = await fetch(req.url, { mode: "cors" });
    if (res.ok) {
      const salinan = res.clone();
      const headers = new Headers(salinan.headers);
      headers.set("x-sw-cached-at", String(Date.now()));
      const body = await salinan.blob();
      await cache.put(req.url, new Response(body, { status: 200, headers }));
      const kunci = await cache.keys();
      if (kunci.length > MAKS_ITEM) await Promise.all(kunci.slice(0, kunci.length - MAKS_ITEM).map((k) => cache.delete(k)));
    }
    return res;
  } catch (err) {
    if (hit) return hit; // offline: pakai yang tersimpan walau sudah lewat 7 hari
    throw err;
  }
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.mode === "navigate") {
    e.respondWith(fetch(req));
    return;
  }
  if (req.method === "GET" && req.destination === "image" && req.url.includes("/storage/v1/object/public/covers/")) {
    e.respondWith(coverDariCache(req));
  }
});
