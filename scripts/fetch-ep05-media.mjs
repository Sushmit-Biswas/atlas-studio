// Replacement photos for EP 05. Accepts only CC0, public domain, CC BY or CC BY-SA.
// Usage: node scripts/fetch-ep05-media.mjs   (add burj-khalifa=1 to take the next match)
import fs from 'node:fs';
const dir = new URL('../engine/public/media/', import.meta.url);
const want = {
  'burj-khalifa': 'Burj Khalifa tower daytime',
  'lotte-world-tower': 'Lotte World Tower Seoul',
  'shanghai-tower': 'Shanghai Tower skyscraper',
};
const skip = Object.fromEntries(process.argv.slice(2).map((a) => a.split('=')));
const get = async (u) => {
  const r = await fetch(u, { headers: { 'User-Agent': 'atlas-studio/1.0 (personal video project)' } });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r;
};
for (const [name, words] of Object.entries(want)) {
  if (Object.keys(skip).length && !(name in skip)) continue;
  const url = `https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=40&gsrsearch=${encodeURIComponent(`${words} filetype:bitmap`)}&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=1280`;
  const pages = Object.values((await (await get(url)).json()).query?.pages ?? {}).sort((a, b) => a.index - b.index);
  const pick = pages.filter((p) => {
    const i = p.imageinfo[0];
    const licence = i.extmetadata.LicenseShortName?.value ?? '';
    return i.mime === 'image/jpeg' && i.height > i.width * 1.2 && i.width >= 900
      && /^(CC0|Public domain|CC BY(-SA)? \d)/i.test(licence) && !/logo|map|render|model|diagram/i.test(p.title);
  })[Number(skip[name] ?? 0)];
  if (!pick) { console.log('SKIP', name); continue; }
  const info = pick.imageinfo[0];
  fs.writeFileSync(new URL(`${name}.jpg`, dir), Buffer.from(await (await get(info.thumburl)).arrayBuffer()));
  const m = info.extmetadata;
  const author = (m.Artist?.value ?? 'Unknown').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  const row = `| \`${name}.jpg\` | ${author} | ${m.LicenseShortName.value} | [Commons file](${info.descriptionurl}) |`;
  console.log('OK  ', name, pick.title, '\n     ', row);
  fs.appendFileSync(new URL('CREDITS.md', dir), `\n${row}\n`);
}
console.log('Check each photo, then copy the new credit rows into the video description.');
