// Verification checks for the book and site. Each mode prints "<MODE> OK" only
// when every assertion passed, and exits 1 with the failures otherwise.
// Usage: node scripts/check.mjs map|phase1|site|links|graph|live
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { wordCount, slugify } from './lib.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = join(ROOT, '_site');
const LIVE = 'https://sagebeme.github.io/tired-of-being/';
const book = JSON.parse(readFileSync(join(ROOT, 'content', 'book.json'), 'utf8'));
const chapters = book.phases.flatMap((p) => p.chapters.map((c) => ({ ...c, phase: p.n })));
const failures = [];
const fail = (msg) => failures.push(msg);

/** Recursively list every .html file under a folder. */
function htmlFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return htmlFiles(full);
    return name.endsWith('.html') ? [full] : [];
  });
}

const checks = {
  map() {
    if (book.phases.length !== 7) fail(`expected 7 phases, found ${book.phases.length}`);
    if (chapters.length < 50) fail(`expected at least 50 chapters, found ${chapters.length}`);
    const pages = chapters.reduce((s, c) => s + c.pages, 0);
    if (pages < 300) fail(`planned pages ${pages} < 300`);
    const slugs = new Set();
    for (const c of chapters) {
      if (slugs.has(c.slug)) fail(`duplicate slug ${c.slug}`);
      slugs.add(c.slug);
      for (const key of ['title', 'question', 'street', 'summary']) if (!c[key]) fail(`${c.slug} missing ${key}`);
      if (!c.concepts?.length) fail(`${c.slug} has no concepts`);
    }
    console.log(`${book.phases.length} phases, ${chapters.length} chapters, ${pages} planned pages`);
  },

  phase1() {
    for (const c of chapters.filter((ch) => ch.phase === 1)) {
      const file = join(ROOT, 'content', 'chapters', `${c.slug}.md`);
      if (!existsSync(file)) { fail(`${c.slug}: file missing`); continue; }
      const md = readFileSync(file, 'utf8');
      const words = wordCount(md);
      if (words < 1500) fail(`${c.slug}: ${words} words < 1500`);
      for (const box of ['ASK', 'EVIDENCE', 'READING']) if (!md.includes(`> [!${box}]`)) fail(`${c.slug}: no ${box} box`);
      if (c.status !== 'written') fail(`${c.slug}: status is ${c.status}, expected written`);
      console.log(`${c.slug}: ${words} words`);
    }
  },

  site() {
    if (!existsSync(SITE)) { fail('_site missing: run node scripts/build.mjs'); return; }
    const need = ['index.html', 'blog/index.html', 'blog/feed.xml', 'shelf/index.html', 'help/index.html', 'about/index.html',
      'questions/index.html', 'ideas/index.html', 'graph/index.html', 'assets/style.css',
      ...book.phases.map((p) => `phases/${p.slug}/index.html`),
      ...chapters.filter((c) => existsSync(join(ROOT, 'content', 'chapters', `${c.slug}.md`))).map((c) => `chapters/${c.slug}/index.html`),
      ...readdirSync(join(ROOT, 'content', 'posts')).map((f) => `blog/${f.replace(/\.md$/, '')}/index.html`),
      ...[...new Set(chapters.flatMap((c) => c.concepts))].map((k) => `ideas/${slugify(k)}/index.html`)];
    for (const rel of need) if (!existsSync(join(SITE, rel))) fail(`missing ${rel}`);
    const pages = htmlFiles(SITE).filter((f) => !f.includes(join('graph', 'map')));
    for (const f of pages) {
      const html = readFileSync(f, 'utf8');
      if (!/<p class="foot-help">[^]*?<a href="[^"]*help\/">/.test(html)) fail(`no help link in footer: ${f}`);
      if (/\[!(ASK|EVIDENCE|READING|PAUSE)\]/.test(html)) fail(`unrendered box marker in ${f}`);
    }
    console.log(`${need.length} required files, ${pages.length} pages checked`);
  },

  links() {
    let count = 0;
    for (const f of htmlFiles(SITE).filter((p) => !p.includes(join('graph', 'map')))) {
      const html = readFileSync(f, 'utf8');
      for (const [, url] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
        if (/^(https?:|mailto:|#|data:)/.test(url)) continue;
        if (url.startsWith('/')) { fail(`root-relative link ${url} in ${f}`); continue; }
        count++;
        const target = resolve(dirname(f), url.split('#')[0].split('?')[0]);
        const ok = existsSync(target) && (statSync(target).isFile() || existsSync(join(target, 'index.html')));
        if (!ok) fail(`broken link ${url} in ${f}`);
      }
    }
    console.log(`${count} internal links checked`);
  },

  graph() {
    const file = join(ROOT, 'graphify-out', 'graph.json');
    if (!existsSync(file)) { fail('graphify-out/graph.json missing'); return; }
    const graph = JSON.parse(readFileSync(file, 'utf8'));
    const nodes = graph.nodes?.length ?? 0;
    const edges = (graph.links ?? graph.edges ?? []).length;
    if (nodes < 50) fail(`graph has ${nodes} nodes < 50`);
    if (edges < 50) fail(`graph has ${edges} edges < 50`);
    if (!existsSync(join(SITE, 'graph', 'map', 'index.html'))) fail('interactive graph not published at _site/graph/map/');
    console.log(`graph: ${nodes} nodes, ${edges} edges`);
  },

  async live() {
    const written = chapters.filter((c) => c.status === 'written');
    for (const url of [LIVE, `${LIVE}chapters/${written[0].slug}/`, `${LIVE}help/`, `${LIVE}graph/map/`]) {
      const res = await fetch(url);
      const text = await res.text();
      if (res.status !== 200) fail(`${url} returned ${res.status}`);
      else if (!url.includes('graph/map') && !text.includes('Tired <em>of</em> Being')) fail(`${url} does not look like the book`);
      console.log(`${res.status} ${url}`);
    }
  },
};

const mode = process.argv[2];
if (!checks[mode]) {
  console.error(`usage: node scripts/check.mjs ${Object.keys(checks).join('|')}`);
  process.exit(2);
}
await checks[mode]();
if (failures.length) {
  console.error(failures.map((f) => `FAIL ${f}`).join('\n'));
  process.exit(1);
}
console.log(`${mode.toUpperCase()} OK`);
