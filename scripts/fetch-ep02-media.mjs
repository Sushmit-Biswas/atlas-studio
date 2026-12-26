// Downloads the lead photo of each Wikipedia article and records author + licence for the description.
import fs from 'node:fs';
const dir = new URL('../engine/public/media/', import.meta.url);
const want = {
  'vizhinjam': 'Vizhinjam International Seaport Thiruvananthapuram',
  'chenab-bridge': 'Chenab Rail Bridge',
  'sonamarg-tunnel': 'Z-Morh Tunnel',
  'zojila': 'Zojila Pass',
  'pamban-bridge': 'Pamban Bridge',
  'mumbai-metro3': 'Aqua Line (Mumbai Metro)',
  'namo-bharat': 'Delhi–Meerut Regional Rapid Transit System',
  'expressway': 'Delhi–Mumbai Expressway',
};
const get = async (u) => {
  const r = await fetch(u, { headers: { 'User-Agent': 'atlas-studio/1.0 (personal video project)' } });
  if (!r.ok) throw new Error(`${r.status} ${u}`);
  return r;
};
const credits = [];
for (const [file, title] of Object.entries(want)) {
  try {
    const s = await (await get(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`)).json();
    const src = s.originalimage?.source;
    if (!src || !src.includes('/commons/')) throw new Error('no free Commons lead image');
    const name = decodeURIComponent(src.split('/').pop());
    const q = await (await get(`https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=1600&titles=File:${encodeURIComponent(name)}`)).json();
    const info = Object.values(q.query.pages)[0].imageinfo[0];
    fs.writeFileSync(new URL(`${file}.jpg`, dir), Buffer.from(await (await get(info.thumburl)).arrayBuffer()));
    const m = info.extmetadata;
    const author = (m.Artist?.value ?? 'Unknown').replace(/<[^>]+>/g, '').trim();
    credits.push(`- ${file}.jpg — ${author}, ${m.LicenseShortName?.value ?? 'check licence'}, ${info.descriptionurl}`);
    console.log('OK  ', file, name);
  } catch (e) {
    console.log('SKIP', file, e.message);
  }
}
fs.writeFileSync(new URL('CREDITS-ep02.md', dir), credits.join('\n') + '\n');
console.log('Open every photo and check it shows the right thing before exporting.');
