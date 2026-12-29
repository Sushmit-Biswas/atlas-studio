// Real photos from Wikimedia Commons for EP 06, with author and licence saved.
// Usage: node scripts/fetch-ep06-media.mjs   (add name=1 to take the next match for one you dislike)
import fs from 'node:fs';
const dir = new URL('../engine/public/media/', import.meta.url);
const want = {
  'bridge-canakkale': '1915 Çanakkale Bridge',
  'bridge-akashi': 'Akashi Kaikyo Bridge',
  'bridge-xianxin': 'Xianxin Yangtze River Bridge Nanjing',
  'bridge-yangsigang': 'Yangsigang Yangtze River Bridge',
  'bridge-nansha': 'Nansha Bridge Humen',
  'bridge-shenzhong': 'Shenzhen Zhongshan Bridge',
  'bridge-xihoumen': 'Xihoumen Bridge',
  'bridge-greatbelt': 'Great Belt East Bridge',
  'bridge-zhangjinggao': 'Zhangjinggao Yangtze River Bridge',
};
const skip = Object.fromEntries(process.argv.slice(2).map((a) => a.split('=')));
const get = async (u) => {
  const r = await fetch(u, { headers: { 'User-Agent': 'atlas-studio/1.0 (personal video project)' } });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r;
};
const file = new URL('CREDITS-ep06.md', dir);
const credits = new Map((fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '').split('\n').filter(Boolean).map((l) => [l.split(' ')[1], l]));
for (const [name, words] of Object.entries(want)) {
  if (Object.keys(skip).length && !(name in skip)) continue;
  try {
    const url = `https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=30&gsrsearch=${encodeURIComponent(`${words} filetype:bitmap`)}&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=1600`;
    const pages = Object.values((await (await get(url)).json()).query?.pages ?? {}).sort((a, b) => a.index - b.index);
    const pick = pages.filter((p) => p.imageinfo[0].mime === 'image/jpeg' && p.imageinfo[0].width >= 1000 && /^(CC0|Public domain|CC BY(-SA)? \d)/i.test(p.imageinfo[0].extmetadata.LicenseShortName?.value ?? '') && !/logo|map|diagram|profile|plan/i.test(p.title))[Number(skip[name] ?? 0)];
    if (!pick) throw new Error('no suitable photo');
    const info = pick.imageinfo[0];
    fs.writeFileSync(new URL(`${name}.jpg`, dir), Buffer.from(await (await get(info.thumburl)).arrayBuffer()));
    const m = info.extmetadata;
    const author = (m.Artist?.value ?? 'Unknown').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    const license = m.LicenseShortName?.value ?? 'check licence';
    credits.set(`${name}.jpg`, `- ${name}.jpg by ${author}, ${license}, ${info.descriptionurl}`);
    console.log('OK  ', name, '|', pick.title, '|', author, '|', license);
    await new Promise((r) => setTimeout(r, 400));
  } catch (e) {
    console.log('SKIP', name, e.message);
  }
}
fs.writeFileSync(file, [...credits.values()].join('\n') + '\n');
console.log('Look at every photo and check it shows what its caption says before exporting.');
