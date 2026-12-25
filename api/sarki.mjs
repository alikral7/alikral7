// Canlı şarkı/oyun panelini verir (Vercel işlevi, adresi: /api/sarki).
// Paneli lanyard.kyrie25.dev çizer. Doğrudan README'ye konunca, izin verdiği stale-while-revalidate=3600
// yüzünden GitHub eski şarkıyı uzun süre gösterebiliyor. Burada yalnızca saklama süresi değişir.

const PANEL = 'https://lanyard.kyrie25.dev/api/467257762007482368?' + new URLSearchParams({
  theme: 'dark',
  bg: '1a1b1e', // kart.mjs'deki ZEMIN ile aynı olmalı
  borderRadius: '0 0 6px 6px',
  hideProfile: 'true',
  waveColor: 'transparent',
  waveSpotifyColor: 'transparent',
  idleMessage: 'Şu an bir şey yapmıyorum',
});

let sonPanel; // Servis geçici olarak yanıt vermezse eldeki son panel gösterilir.

export default async function handler(req, res) {
  try {
    const yanit = await fetch(PANEL, { signal: AbortSignal.timeout(8000) });
    if (!yanit.ok || !yanit.headers.get('content-type')?.includes('svg')) throw new Error(`HTTP ${yanit.status}`);
    sonPanel = await yanit.text();
  } catch (e) {
    console.error(`Panel yenilenemedi: ${e.message}`);
  }
  if (!sonPanel) return res.status(503).send('Panel şu an hazırlanamıyor');
  res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=30, s-maxage=30');
  res.setHeader('Vercel-CDN-Cache-Control', 'max-age=15');
  res.status(200).send(sonPanel);
}
