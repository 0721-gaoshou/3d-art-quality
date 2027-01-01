#!/usr/bin/env node
// First-run fetch of the reference projects used by this skill.
//
// The skill ships only links, INDEX notes and the distilled rules; the upstream projects
// themselves (hundreds of MB) are downloaded on first run into references/<name>/ at the
// pinned commits below. After that everything is local and works offline.
//
// Requirements: Node.js 18+ and internet access for this script only.
//
// Usage:
//   node scripts/fetch-references.mjs                  fetch every project that is not present yet
//   node scripts/fetch-references.mjs edinburgh treegen   fetch only the named projects
//   node scripts/fetch-references.mjs --force          re-download and overwrite existing files
//   node scripts/fetch-references.mjs --list           list projects, sizes and pinned commits
//   node scripts/fetch-references.mjs edinburgh --assets   also run tools/assets.py (Poly Haven materials, ~300 MB)

import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {mkdir, writeFile} from 'node:fs/promises';
import {dirname, join, normalize, relative, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync, inflateRawSync} from 'node:zlib';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const PROJECTS = {
  edinburgh: {
    title: 'Edinburgh Through-the-Lens (w1379)',
    dir: 'references/edinburgh-through-the-lens',
    marker: 'src/craft.py',
    downloads: [
      {kind: 'tar', url: 'https://codeload.github.com/w1379/Edinburgh-Through-the-Lens/tar.gz/1bc5166'},
    ],
    post: [
      'Materials (≈300 MB, SHA-256 verified): cd references/edinburgh-through-the-lens && python tools/assets.py',
      'Build: pip install -r requirements.txt; set BLENDER=<blender 5.2>; python tools/build.py prepare && python tools/build.py prints',
    ],
    assets: 'tools/assets.py',
  },
  treegen: {
    title: 'TreeGen Studio / ProcThreeTree v2.33.0 (SamG-Coder)',
    dir: 'references/treegen-studio',
    marker: 'dist/TreeGen.html',
    downloads: [
      {kind: 'tar', url: 'https://codeload.github.com/SamG-Coder/ProcThreeTree/tar.gz/00129e3'},
      {kind: 'zip', url: 'https://github.com/SamG-Coder/ProcThreeTree/releases/download/v2.33.0/TreeGen-Engines.zip', sha256: '2bad0167f074a397db3775f1aba2d5cf7416337d42f5ca532610b5a7ff4af13c'},
    ],
    post: [
      'Open references/treegen-studio/dist/TreeGen.html (or index.html) in Chrome/Edge — offline Studio, no server needed',
      'Blender add-on: references/treegen-studio/plugins/blender/treegen.py (Blender 4.3+); full source is under references/treegen-studio/src and editor/',
    ],
  },
  humanoit: {
    title: 'Humanoit 1.7.0 (azakhary)',
    dir: 'references/humanoit',
    marker: 'public/humanoit.png',
    downloads: [
      {kind: 'tar', url: 'https://codeload.github.com/azakhary/humanoit/tar.gz/9590657'},
    ],
    post: [
      'Run the editor: cd references/humanoit && npm ci && npm run setup:local && npm run dev  → http://localhost:5848/editor',
      'setup:local accepts the publisher terms and downloads ~83 MB of character data; after that the editor works offline',
    ],
  },
  'anime-pilot': {
    title: 'anime-pilot / anime-character-in-code (andrewtdiz)',
    dir: 'references/anime-pilot',
    marker: 'scripts/compare.py',
    flatten: '.claude/skills/anime-character-in-code',
    downloads: [
      {kind: 'tar', url: 'https://codeload.github.com/andrewtdiz/anime-pilot/tar.gz/acd77b1dc71295ae664a1c0c40779b85bf34cda2'},
    ],
    post: [
      'compare.py needs Pillow: python references/anime-pilot/scripts/compare.py --help',
      'The Clay Engine project sits at the root of references/anime-pilot/ (clay.json, models/, src/, tools/, tests/, assets/); clay run needs Clay CLI 0.5.8',
    ],
  },
  'anime-character-studio': {
    title: 'anime-character-studio (ycwdjb599-hub)',
    dir: 'references/anime-character-studio',
    marker: 'scripts/studio.py',
    flatten: 'skills/anime-character-studio',
    downloads: [
      {kind: 'tar', url: 'https://codeload.github.com/ycwdjb599-hub/anime-character-studio/tar.gz/51093bdd6c6e5359c9876153336a5392404622ae'},
    ],
    post: [
      'Check helpers: python references/anime-character-studio/scripts/studio.py doctor (Python 3.10+, FFmpeg/ffprobe)',
      'portrait.py / review.py need Blender 5.1.2+ (set BLENDER_BIN if Blender is not on PATH)',
    ],
  },
};

const args = process.argv.slice(2);
const flags = new Set(args.filter(a => a.startsWith('--')));
const names = args.filter(a => !a.startsWith('--'));
const force = flags.has('--force');

if (flags.has('--help') || flags.has('-h')) {
  console.log(`Usage: node scripts/fetch-references.mjs [names...] [--force] [--list] [--assets]

Projects: ${Object.keys(PROJECTS).join(', ')}
Fetches each project into references/<name>/ at its pinned commit. Without names, fetches all.
--force   re-download even if the project is already present
--assets  run Edinburgh tools/assets.py after fetching (downloads ~300 MB of Poly Haven materials)
--list    show projects, pinned sources and where they are installed`);
  process.exit(0);
}

if (flags.has('--list')) {
  for (const [name, p] of Object.entries(PROJECTS)) {
    console.log(`${name}\n  ${p.title}\n  dir: ${p.dir}\n  ${p.downloads.map(d => d.url).join('\n  ')}`);
  }
  process.exit(0);
}

function sha256(buf) {
  return createHash('sha256').update(buf).digest('hex');
}

function cstr(buf, start, length) {
  let end = start;
  const stop = start + length;
  while (end < stop && buf[end] !== 0) end++;
  return buf.toString('utf8', start, end);
}

function parseOctal(buf) {
  const s = buf.toString('ascii').replace(/\0.*$/, '').trim();
  if (!s) return 0;
  if (buf[0] & 0x80) {
    let n = 0;
    for (const b of buf) n = n * 256 + b;
    return n;
  }
  return parseInt(s, 8);
}

function parseTar(buf) {
  const files = [];
  let off = 0;
  let paxPath = null;
  let longName = null;
  while (off + 512 <= buf.length) {
    const header = buf.subarray(off, off + 512);
    let empty = true;
    for (const b of header) if (b !== 0) { empty = false; break; }
    if (empty) break;
    let name = cstr(header, 0, 100);
    const prefix = cstr(header, 345, 155);
    if (prefix) name = `${prefix}/${name}`;
    const size = parseOctal(header.subarray(124, 136));
    const type = String.fromCharCode(header[156] || 48);
    const start = off + 512;
    const data = buf.subarray(start, start + size);
    off = start + Math.ceil(size / 512) * 512;
    if (type === 'x') {
      for (const rec of data.toString('utf8').split('\n')) {
        const m = rec.match(/^\d+ path=(.*)$/);
        if (m) paxPath = m[1];
      }
      continue;
    }
    if (type === 'g') continue;
    if (type === 'L') { longName = cstr(data, 0, data.length); continue; }
    if (paxPath) { name = paxPath; paxPath = null; }
    if (longName) { name = longName; longName = null; }
    if (type === '0' || type === '\0') files.push({name, data});
  }
  return files;
}

function parseZip(buf) {
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65558); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('Not a zip archive');
  const count = buf.readUInt16LE(eocd + 10);
  let off = buf.readUInt32LE(eocd + 16);
  const files = [];
  for (let i = 0; i < count; i++) {
    if (buf.readUInt32LE(off) !== 0x02014b50) throw new Error('Bad zip central directory');
    const method = buf.readUInt16LE(off + 10);
    const compSize = buf.readUInt32LE(off + 20);
    const nameLen = buf.readUInt16LE(off + 28);
    const extraLen = buf.readUInt16LE(off + 30);
    const commentLen = buf.readUInt16LE(off + 32);
    const localOff = buf.readUInt32LE(off + 42);
    const name = buf.toString('utf8', off + 46, off + 46 + nameLen);
    off += 46 + nameLen + extraLen + commentLen;
    if (name.endsWith('/')) continue;
    const lNameLen = buf.readUInt16LE(localOff + 26);
    const lExtraLen = buf.readUInt16LE(localOff + 28);
    const start = localOff + 30 + lNameLen + lExtraLen;
    const comp = buf.subarray(start, start + compSize);
    let data;
    if (method === 0) data = comp;
    else if (method === 8) data = inflateRawSync(comp);
    else throw new Error(`Unsupported zip method ${method} for ${name}`);
    files.push({name, data});
  }
  return files;
}

function commonPrefix(names) {
  if (!names.length || !names.every(n => n.includes('/'))) return '';
  const first = names[0].split('/')[0];
  return names.every(n => n.split('/')[0] === first) ? first + '/' : '';
}

async function download(url, {retries = 3, idleMs = 60000} = {}) {
  process.stdout.write(`  GET ${url}\n`);
  for (let attempt = 1; ; attempt++) {
    const controller = new AbortController();
    let timer = setTimeout(() => controller.abort(), idleMs);
    try {
      const res = await fetch(url, {redirect: 'follow', signal: controller.signal});
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
      const chunks = [];
      let received = 0;
      const reader = res.body.getReader();
      for (;;) {
        clearTimeout(timer);
        timer = setTimeout(() => controller.abort(), idleMs);
        const {done, value} = await reader.read();
        if (done) break;
        chunks.push(Buffer.from(value));
        received += value.length;
      }
      clearTimeout(timer);
      return Buffer.concat(chunks, received);
    } catch (error) {
      clearTimeout(timer);
      if (attempt > retries) throw error;
      console.log(`  retry ${attempt}/${retries} after: ${error.message}`);
      await new Promise(resolve => setTimeout(resolve, 2000 * attempt));
    }
  }
}

async function flattenDir(dest, sub) {
  const {readdir, mkdir, copyFile} = await import('node:fs/promises');
  const path = await import('node:path');
  const from = resolve(dest, sub);
  let copied = 0;
  async function walk(dir) {
    for (const entry of await readdir(dir, {withFileTypes: true})) {
      const p = path.join(dir, entry.name);
      if (entry.isDirectory()) { await walk(p); continue; }
      const out = path.join(dest, path.relative(from, p));
      await mkdir(path.dirname(out), {recursive: true});
      await copyFile(p, out);
      copied++;
    }
  }
  await walk(from);
  return copied;
}

async function extract(files, dest, stripPrefix) {
  let written = 0;
  for (const {name, data} of files) {
    let rel = name.replace(/\\/g, '/');
    if (stripPrefix && rel.startsWith(stripPrefix)) rel = rel.slice(stripPrefix.length);
    rel = rel.replace(/^\.\//, '');
    if (!rel) continue;
    const out = resolve(dest, rel);
    const relCheck = relative(dest, out);
    if (relCheck.startsWith('..') || relCheck === '' || relCheck.includes(`..${sep}`)) continue;
    await mkdir(dirname(out), {recursive: true});
    await writeFile(out, data);
    written++;
  }
  return written;
}

const selected = names.length ? names : Object.keys(PROJECTS);
for (const name of selected) {
  if (!PROJECTS[name]) {
    console.error(`Unknown project "${name}". Known: ${Object.keys(PROJECTS).join(', ')}`);
    process.exitCode = 1;
    continue;
  }
}

for (const name of selected) {
  const project = PROJECTS[name];
  if (!project) continue;
  const dest = resolve(ROOT, project.dir);
  const marker = resolve(dest, project.marker);
  console.log(`\n== ${name}: ${project.title}`);
  if (!force && existsSync(marker)) {
    console.log(`  already fetched (${project.dir}/${project.marker} exists) — use --force to refresh`);
    continue;
  }
  try {
    for (const dl of project.downloads) {
      const buf = await download(dl.url);
      if (dl.sha256) {
        const got = sha256(buf);
        if (got !== dl.sha256) throw new Error(`SHA-256 mismatch for ${dl.url}\n  expected ${dl.sha256}\n  got      ${got}`);
        console.log(`  SHA-256 verified (${(buf.length / 1048576).toFixed(1)} MB)`);
      } else {
        console.log(`  downloaded ${(buf.length / 1048576).toFixed(1)} MB`);
      }
      const files = dl.kind === 'zip' ? parseZip(buf) : parseTar(gunzipSync(buf));
      const prefix = commonPrefix(files.map(f => f.name));
      const written = await extract(files, dest, prefix);
      console.log(`  extracted ${written} files → ${project.dir}/`);
    }
    if (project.flatten && existsSync(resolve(dest, project.flatten))) {
      const n = await flattenDir(dest, project.flatten);
      console.log(`  copied ${n} skill files from ${project.flatten}/ to ${project.dir}/`);
    }
    if (!existsSync(marker)) console.warn(`  warning: expected ${project.marker} was not found after extraction`);
    for (const line of project.post || []) console.log(`  next: ${line}`);
    if (flags.has('--assets') && project.assets) {
      const python = ['python', 'python3', 'py'].find(cmd => spawnSync(cmd, ['--version'], {stdio: 'ignore'}).status === 0);
      if (!python) console.warn('  --assets: no python found on PATH; run tools/assets.py manually');
      else {
        console.log(`  running ${python} ${project.assets}`);
        const r = spawnSync(python, [project.assets], {cwd: dest, stdio: 'inherit'});
        if (r.status !== 0) console.warn(`  tools/assets.py exited with code ${r.status}`);
      }
    }
  } catch (error) {
    console.error(`  FAILED: ${error.message}`);
    process.exitCode = 1;
  }
}

console.log('\nDone. Fetched projects live under references/<name>/ next to their INDEX.md.');
