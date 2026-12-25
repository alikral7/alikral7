// Discord profil kartını SVG olarak üretir: node kart.mjs <çıktı.svg>
// Durum ve isim Lanyard'dan, rozetler dcdn.dstn.to'dan, görseller Discord'dan gelir.
// Alt kenarı düzdür: README'de hemen altına aynı renkteki (#3a0a10) canlı şarkı/oyun paneli yapışır.
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

const ID = '467257762007482368';
const CDN = 'https://cdn.discordapp.com';
// Rozet servisi yanıt vermezse kullanılır: Nitro Emerald, Server Booster (son seviye)
const YEDEK_ROZETLER = ['11e2d339068b55d3a506cff34d3780f3', 'ec92202290b48d0879b7413d2dde3bab'];

const get = async url => {
  const res = await fetch(url, { signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res;
};
const json = async url => (await get(url)).json();
const png = async url => 'data:image/png;base64,' + Buffer.from(await (await get(url)).arrayBuffer()).toString('base64');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const DOT = {
  online: '<circle r="17" fill="#43a25a"/>',
  idle: '<circle r="17" fill="#ca9654"/><circle cx="-7" cy="-7" r="12" fill="#070405"/>',
  dnd: '<circle r="17" fill="#d83a42"/><rect x="-10" y="-3.500" width="20" height="7" rx="3.500" fill="#070405"/>',
  offline: '<circle r="17" fill="#82838b"/><circle r="8" fill="#070405"/>',
};

async function card() {
  const [{ data }, badges] = await Promise.all([
    json(`https://api.lanyard.rest/v1/users/${ID}`),
    json(`https://dcdn.dstn.to/profile/${ID}`).then(p => p.badges.map(b => b.icon)).catch(() => YEDEK_ROZETLER),
  ]);
  const user = data.discord_user;
  const status = data.activities.find(a => a.type === 4);
  const plate = user.collectibles?.nameplate;
  const [avatar, plateImg, emoji, ...icons] = await Promise.all([
    png(user.avatar ? `${CDN}/avatars/${ID}/${user.avatar}.png?size=256` : `${CDN}/embed/avatars/0.png`),
    plate && png(`${CDN}/assets/collectibles/${plate.asset}static.png`),
    status?.emoji?.id && png(`${CDN}/emojis/${status.emoji.id}.png?size=48`),
    ...badges.map(icon => png(`${CDN}/badge-icons/${icon}.png`)),
  ]);
  const name = user.global_name || user.username;
  const mood = [status?.emoji && !status.emoji.id && status.emoji.name, status?.state].filter(Boolean).join(' ');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 200" width="800" height="200" role="img" aria-label="Discord: ${esc(name)} (${esc(user.username)})">
<defs><clipPath id="c"><path d="M0 200V12A12 12 0 0 1 12 0H788A12 12 0 0 1 800 12V200Z"/></clipPath><clipPath id="a"><circle cx="110" cy="100" r="66"/></clipPath>
<linearGradient id="g"><stop offset=".25" stop-color="#070405"/><stop offset="1" stop-color="#3a0a10"/></linearGradient></defs>
<style>div,span{box-sizing:border-box}.w{height:200px;display:flex;flex-direction:column;justify-content:center;font-family:"gg sans","Segoe UI","Noto Sans",Helvetica,Arial,sans-serif;color:#b9a5a3;white-space:nowrap}
.n{font-size:42px;line-height:50px;font-weight:700;color:#f3e9e6}.u{display:flex;align-items:center;gap:12px;font-size:24px;line-height:44px;color:#f3e9e6}
.b{display:flex;gap:6px;padding:5px 9px;border-radius:11px;background:#070405c7}.b img{width:32px;height:32px;display:block}.s{font-size:22px;line-height:34px;overflow:hidden;text-overflow:ellipsis}.s img{height:24px;vertical-align:-4px;margin-right:6px}</style>
<g clip-path="url(#c)"><rect width="800" height="200" fill="url(#g)"/>
${plateImg ? `<image href="${plateImg}" x="-267" width="1067" height="200" preserveAspectRatio="xMaxYMid slice"/>` : ''}
<path d="M0 187C150 172 290 176 430 187S690 203 800 184V201H0Z" fill="#3a0a10"/></g>
<image href="${avatar}" x="44" y="34" width="132" height="132" clip-path="url(#a)"/>
<g transform="translate(156 146)"><circle r="24" fill="#070405"/>${DOT[data.discord_status] ?? DOT.offline}</g>
<foreignObject x="206" width="570" height="200"><div xmlns="http://www.w3.org/1999/xhtml" class="w">
<div class="n">${esc(name)}</div>
<div class="u"><span>${esc(user.username)}</span>${icons.length ? `<span class="b">${icons.map(i => `<img src="${i}" alt=""/>`).join('')}</span>` : ''}</div>
${mood || emoji ? `<div class="s">${emoji ? `<img src="${emoji}" alt=""/>` : ''}${esc(mood)}</div>` : ''}
</div></foreignObject>
</svg>
`;
}

const out = process.argv[2];
try {
  const svg = await card();
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, svg);
} catch (e) {
  // Bir servis geçici olarak yanıt vermezse dosya yazılmaz, profildeki son kart kalır.
  console.log(`Kart güncellenmedi: ${e.message}`);
}
