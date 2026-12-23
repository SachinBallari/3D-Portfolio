// Checks js/site-content.js against the files: every project opens its own file and
// shows its own preview, and the page, laptop, camera and sketchbook agree.
// Run from the project folder:  node scripts/check-content.mjs
import fs from 'node:fs'; import vm from 'node:vm';
const ctx = { window: {} }; vm.runInNewContext(fs.readFileSync('js/site-content.js', 'utf8'), ctx);
const C = ctx.window.SITE_CONTENT, finder = fs.readFileSync('laptop/finder-screen.html', 'utf8'); let bad = 0;
const ok = (t, m) => { if (!t) { bad++; console.log('  FAIL', m); } };
const chunks = vm.runInNewContext('(' + finder.match(/window\.CASE_CHUNKS = (\{[\s\S]*?\});/)[1] + ')');
const used = new Map();
for (const p of [...C.projects, ...C.caseStudy2]) {
  const files = chunks[p.src] || [], prev = `previews/${p.key}/preview.webp`;
  console.log(`${p.name.padEnd(15)} ${p.key.padEnd(20)} ${files.join(', ')}  |  ${prev}`);
  ok(files.length, p.name + ': no case-study file');
  for (const f of [...files, prev]) { ok(fs.existsSync('laptop/' + f), 'missing ' + f); ok(!used.has(f), `${f} is shared with ${used.get(f)}`); used.set(f, p.key); }
  for (const f of files) ok(fs.readFileSync('laptop/' + f, 'utf8').includes(`__caseParts["${p.src}"]`), f + ' belongs to another project');
}
const has = (dir, list) => list.forEach(f => ok(fs.existsSync(dir + f), 'missing ' + dir + f));
has('camera/photos/', C.media.photos); has('camera/video/', C.media.films); has('album/assets/artwork/', C.media.drawings);
has('camera/video/posters/', C.media.films.map(f => f.replace(/\.mp4$/, '.jpg')));
const cam = fs.readFileSync('camera/sony-fx3-screen.html', 'utf8'), list = n => vm.runInNewContext(cam.match(new RegExp(`const ${n} = (\\[[\\s\\S]*?\\]);`))[1]);
const same = (a, b, m) => ok(a.length === b.length && a.every((x, i) => x === b[i]), m);
same(list('photographyMedia').map(f => f.replace('photos/', '')), C.media.photos, 'camera and laptop photo lists differ');
same(list('videographyMedia').map(f => f.replace('video/', '')), C.media.films, 'camera and laptop film lists differ');
const art = vm.runInNewContext(fs.readFileSync('album/config.js', 'utf8') + ';artworks').map(a => a.src);
same(art, C.media.drawings, 'sketchbook and laptop drawing lists differ (the order matters: the enlarged view uses it)');
for (const f of [...C.media.photos, ...C.media.films, ...C.media.drawings]) ok(C.describe[f], 'no description for ' + f);
console.log(`${C.media.photos.length} photographs, ${C.media.films.length} films, ${C.media.drawings.length} drawings`);
console.log(bad ? `${bad} problem(s)` : 'All good: nothing missing, nothing shared between projects.'); process.exit(bad ? 1 : 0);
