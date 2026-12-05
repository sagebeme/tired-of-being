// Builds the static website into _site/ from content/ and graphify-out/.
// Usage: node scripts/build.mjs
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, readdirSync, copyFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseFrontMatter, renderMarkdown, relativize, wordCount, esc, slugify, WORDS_PER_PAGE } from './lib.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, '_site');
const read = (...p) => readFileSync(join(ROOT, ...p), 'utf8');
const book = JSON.parse(read('content', 'book.json'));
const REPO = 'https://github.com/sagebeme/tired-of-being';

// ---- Load content -------------------------------------------------------
let number = 0;
const chapters = [];
for (const phase of book.phases) {
  for (const ch of phase.chapters) {
    const file = join(ROOT, 'content', 'chapters', `${ch.slug}.md`);
    const md = existsSync(file) ? readFileSync(file, 'utf8') : null;
    chapters.push({ ...ch, n: ++number, phase, md, words: md ? wordCount(md) : 0 });
  }
}
const written = chapters.filter((c) => c.md);
const posts = readdirSync(join(ROOT, 'content', 'posts')).filter((f) => f.endsWith('.md')).sort().reverse()
  .map((f) => {
    const { data, body } = parseFrontMatter(read('content', 'posts', f));
    return { ...data, slug: f.replace(/\.md$/, ''), phase: Number(data.phase), body };
  });
const page = (name) => parseFrontMatter(read('content', 'pages', `${name}.md`));

const concepts = new Map();
for (const ch of chapters) for (const c of ch.concepts) {
  if (!concepts.has(c)) concepts.set(c, []);
  concepts.get(c).push(ch);
}

const plannedPages = chapters.reduce((s, c) => s + c.pages, 0);
const writtenPages = Math.round(written.reduce((s, c) => s + c.words, 0) / WORDS_PER_PAGE);
const percent = Math.round((written.length / chapters.length) * 100);

// ---- Layout -------------------------------------------------------------
// Awareness ribbon: teal and purple halves (prevention, support, remembrance, healing).
const RIBBON = `<svg viewBox="0 0 24 32" aria-hidden="true" focusable="false"><path d="M4 30 L12 15 C5 8 6 2 12 2" fill="none" stroke="var(--teal)" stroke-width="3.6" stroke-linecap="round"/><path d="M12 2 C18 2 19 8 12 15 L20 30" fill="none" stroke="var(--purple)" stroke-width="3.6" stroke-linecap="round"/></svg>`;

const NAV = [['/', 'Book'], ['/blog/', 'Blog'], ['/questions/', 'Street Questions'], ['/ideas/', 'Ideas'],
  ['/graph/', 'Graph'], ['/shelf/', 'Shelf'], ['/about/', 'About']];

function layout({ title, path, body, description = book.subtitle }) {
  const depth = path.split('/').filter(Boolean).length;
  const nav = NAV.map(([href, label]) => `<a href="${href}"${href === path ? ' aria-current="page"' : ''}>${label}</a>`).join('');
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title === book.title ? title : `${title} · ${book.title}`)}</title>
<meta name="description" content="${esc(description)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<script>try{var t=localStorage.getItem('theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}</script>
<link rel="stylesheet" href="/assets/style.css">
<link rel="alternate" type="application/rss+xml" title="${esc(book.title)} blog" href="/blog/feed.xml">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="site-head">
  <a class="brand" href="/">${RIBBON}<span>Tired <em>of</em> Being</span></a>
  <nav aria-label="Main">${nav}<a class="nav-help" href="/help/">Need help now?</a><button class="theme-toggle" type="button" data-theme-toggle hidden>Theme</button></nav>
</header>
<main id="main">
${body}
</main>
<footer class="site-foot">
  <p class="foot-help">This book talks about exhaustion and suicide, never about methods. If you're struggling right now, <a href="/help/">find a helpline</a>. You don't need to be in crisis to call.</p>
  <p>${esc(book.title)} by ${esc(book.author)} · free and open on <a href="${REPO}">GitHub</a> · text under <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" rel="license">CC BY-NC-SA 4.0</a> · <a href="/blog/feed.xml">RSS</a></p>
</footer>
<script>
// Light/dark switch: the reader's choice is saved; with no choice the device setting is used.
(function () {
  var button = document.querySelector('[data-theme-toggle]');
  var root = document.documentElement;
  var media = matchMedia('(prefers-color-scheme: dark)');
  function current() { return root.dataset.theme || (media.matches ? 'dark' : 'light'); }
  function label() {
    var next = current() === 'dark' ? 'light' : 'dark';
    button.textContent = next === 'dark' ? 'Dark mode' : 'Light mode';
    button.setAttribute('aria-label', 'Switch to ' + next + ' mode');
  }
  button.hidden = false;
  label();
  button.addEventListener('click', function () {
    var next = current() === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch (e) { /* storage blocked: switch still works for this page */ }
    label();
  });
  media.addEventListener('change', label);
})();
</script>
</body>
</html>
`;
  write(path, relativize(html, depth));
}

function write(path, html) {
  const dir = join(OUT, ...path.split('/').filter(Boolean));
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), html);
}

const chapterUrl = (c) => `/chapters/${c.slug}/`;
const phaseUrl = (p) => `/phases/${p.slug}/`;
const fmtDate = (d) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

function chapterItem(c) {
  const head = c.md
    ? `<a href="${chapterUrl(c)}">${esc(c.title)}</a>`
    : `<span>${esc(c.title)}</span> <span class="tag">coming</span>`;
  return `<li class="ch ${c.md ? 'is-written' : 'is-planned'}">
  <span class="ch-n">${String(c.n).padStart(2, '0')}</span>
  <div><h3>${head}</h3><p class="q">${esc(c.question)}</p><p class="sum">${esc(c.summary)}</p></div>
</li>`;
}

function postItem(p) {
  return `<li class="post"><time datetime="${p.date}">${fmtDate(p.date)}</time><a href="/blog/${p.slug}/">${esc(p.title)}</a></li>`;
}

// ---- Pages --------------------------------------------------------------
rmSync(OUT, { recursive: true, force: true });
mkdirSync(join(OUT, 'assets'), { recursive: true });
copyFileSync(join(ROOT, 'site', 'style.css'), join(OUT, 'assets', 'style.css'));
writeFileSync(join(OUT, '.nojekyll'), '');

layout({
  title: book.title, path: '/', body: `
<section class="hero">
  <p class="eyebrow">An open book by ${esc(book.author)}</p>
  <h1 class="sentence">I'm not tired of <span>living</span>.<br>I'm tired of <mark>being alive</mark>.</h1>
  <p class="lede">A curious field guide to why it feels like this. Not a pep talk: a set of questions, the research behind them, and street questions you can take outside.</p>
  <p class="actions"><a class="button" href="${chapterUrl(written[0])}">Start reading</a><a class="button ghost" href="/blog/">Read the blog</a></p>
</section>
<section class="battery" aria-label="How much of the book is written">
  <div class="battery-cell"><span style="width:${percent}%"></span></div>
  <p><strong>Battery at ${percent}%.</strong> ${written.length} of ${chapters.length} chapters written · about ${writtenPages} pages so far (${plannedPages} were planned). The book grows one phase at a time.</p>
</section>
<section class="phases">
  <h2>Seven phases</h2>
  <ol class="phase-list">${book.phases.map((p) => {
    const chs = chapters.filter((c) => c.phase === p);
    const done = chs.filter((c) => c.md).length;
    return `<li><a href="${phaseUrl(p)}"><span class="phase-n">${p.n}</span><span class="phase-t">${esc(p.title)}</span>
      <span class="phase-q">${esc(p.question)}</span><span class="phase-s">${done ? `${done}/${chs.length} chapters out` : `${chs.length} chapters planned`}</span></a></li>`;
  }).join('')}</ol>
</section>
<section class="latest"><h2>From the blog</h2><ul class="post-list">${posts.slice(0, 3).map(postItem).join('')}</ul></section>
<section class="legend">
  <h2>How to read it</h2>
  <div class="legend-grid">
    <aside class="box box-evidence"><p class="box-label">Evidence</p><p>What research found, with sources. Weak or disputed findings are flagged.</p></aside>
    <aside class="box box-reading"><p class="box-label">Reading</p><p>Interpretation. A way of seeing it. Argue with it.</p></aside>
    <aside class="box box-ask"><p class="box-label">Ask</p><p>Street questions for strangers, friends, podcast guests, or yourself.</p></aside>
  </div>
</section>
<section class="colours">
  <h2>Why these colours</h2>
  <p>This site is dressed in the colours people use for suicide awareness. They aren't decoration. Each one has a job.</p>
  <ul class="swatches">
    <li><span class="swatch swatch-tp" aria-hidden="true"></span><div><h3>Teal and purple</h3><p>Prevention, support, remembrance and healing for everyone affected by suicide. They carry the book's voice: evidence in teal, reflection in purple.</p></div></li>
    <li><span class="swatch swatch-yo" aria-hidden="true"></span><div><h3>Yellow, edged with orange</h3><p>Reaching out. Used for suicide prevention campaigns and World Suicide Prevention Day. Here it marks only one thing: <a href="/help/">where to get help</a>.</p></div></li>
    <li><span class="swatch swatch-ribbon" aria-hidden="true">${RIBBON}</span><div><h3>The ribbon</h3><p>Half teal, half purple: the people we're trying to keep here, and the people we remember.</p></div></li>
  </ul>
</section>` });

for (const p of book.phases) {
  const chs = chapters.filter((c) => c.phase === p);
  const phasePosts = posts.filter((post) => post.phase === p.n);
  layout({
    title: `Phase ${p.n}: ${p.title}`, path: phaseUrl(p), description: p.question, body: `
<header class="page-head"><p class="eyebrow">Phase ${p.n} of ${book.phases.length}</p><h1>${esc(p.title)}</h1><p class="lede">${esc(p.question)}</p></header>
<p class="phase-summary">${esc(p.summary)}</p>
<ol class="chapter-list">${chs.map(chapterItem).join('')}</ol>
${phasePosts.length ? `<section><h2>Phase ${p.n} on the blog</h2><ul class="post-list">${phasePosts.map(postItem).join('')}</ul></section>` : ''}
<nav class="pager">${p.n > 1 ? `<a href="${phaseUrl(book.phases[p.n - 2])}">← Phase ${p.n - 1}</a>` : '<span></span>'}${p.n < book.phases.length ? `<a href="${phaseUrl(book.phases[p.n])}">Phase ${p.n + 1} →</a>` : ''}</nav>` });
}

written.forEach((c, i) => {
  const prev = written[i - 1];
  const next = written[i + 1];
  const minutes = Math.max(1, Math.round(c.words / 230));
  layout({
    title: c.title, path: chapterUrl(c), description: c.question, body: `
<article class="chapter">
  <header class="page-head">
    <p class="eyebrow"><a href="${phaseUrl(c.phase)}">Phase ${c.phase.n}: ${esc(c.phase.title)}</a> · Chapter ${c.n} · ${minutes} min read</p>
    <h1>${esc(c.title)}</h1>
    <p class="lede">${esc(c.question)}</p>
  </header>
  <div class="prose">${renderMarkdown(c.md)}</div>
  <footer class="chapter-foot">
    <aside class="box box-ask"><p class="box-label">Take it outside</p><p>${esc(c.street)}</p></aside>
    <p class="ideas">Ideas in this chapter: ${c.concepts.map((k) => `<a href="/ideas/${slugify(k)}/">${esc(k)}</a>`).join(' · ')}</p>
    <p class="edit"><a href="${REPO}/blob/main/content/chapters/${c.slug}.md">Suggest an edit on GitHub</a></p>
  </footer>
  <nav class="pager">${prev ? `<a href="${chapterUrl(prev)}">← ${esc(prev.title)}</a>` : '<span></span>'}${next ? `<a href="${chapterUrl(next)}">${esc(next.title)} →</a>` : `<a href="${phaseUrl(book.phases[c.phase.n] ?? c.phase)}">What's next →</a>`}</nav>
</article>` });
});

layout({
  title: 'Blog', path: '/blog/', description: 'News from the book, one post per phase.', body: `
<header class="page-head"><p class="eyebrow">Blog</p><h1>Field reports</h1><p class="lede">Every phase opens with a post. Subscribe with <a href="/blog/feed.xml">RSS</a>.</p></header>
${book.phases.map((p) => {
    const list = posts.filter((post) => post.phase === p.n);
    return `<section class="blog-phase"><h2><a href="${phaseUrl(p)}">Phase ${p.n}: ${esc(p.title)}</a></h2>${list.length ? `<ul class="post-list">${list.map(postItem).join('')}</ul>` : '<p class="muted">Not open yet.</p>'}</section>`;
  }).join('')}
<section class="blog-phase"><h2>About the project</h2><ul class="post-list">${posts.filter((p) => p.phase === 0).map(postItem).join('')}</ul></section>` });

for (const p of posts) {
  layout({
    title: p.title, path: `/blog/${p.slug}/`, body: `
<article class="chapter"><header class="page-head"><p class="eyebrow"><time datetime="${p.date}">${fmtDate(p.date)}</time>${p.phase ? ` · <a href="${phaseUrl(book.phases[p.phase - 1])}">Phase ${p.phase}</a>` : ''}</p><h1>${esc(p.title)}</h1></header>
<div class="prose">${renderMarkdown(p.body)}</div></article>` });
}

const SITE = 'https://sagebeme.github.io/tired-of-being';
mkdirSync(join(OUT, 'blog'), { recursive: true });
writeFileSync(join(OUT, 'blog', 'feed.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>${esc(book.title)}</title><link>${SITE}/</link><description>${esc(book.subtitle)}</description>
${posts.map((p) => `<item><title>${esc(p.title)}</title><link>${SITE}/blog/${p.slug}/</link><guid>${SITE}/blog/${p.slug}/</guid><pubDate>${new Date(`${p.date}T00:00:00Z`).toUTCString()}</pubDate></item>`).join('\n')}
</channel></rss>
`);

layout({
  title: 'Street Questions', path: '/questions/', description: 'Every street question in the book, for conversations on camera, on a podcast or on a walk.', body: `
<header class="page-head"><p class="eyebrow">For conversations</p><h1>Street questions</h1><p class="lede">One question per chapter, for strangers, friends, podcast guests or yourself. Ask with real curiosity. Listen more than you talk.</p></header>
<aside class="box box-pause"><p class="box-label">Before you film</p><p>Get consent, never push someone to share more than they want, and if anyone says they're in danger, stop recording and point them to <a href="/help/">help</a>.</p></aside>
${book.phases.map((p) => `<section><h2>Phase ${p.n}: ${esc(p.title)}</h2><ol class="questions">${chapters.filter((c) => c.phase === p)
    .map((c) => `<li><p>${esc(c.street)}</p><span>from ${c.md ? `<a href="${chapterUrl(c)}">${esc(c.title)}</a>` : esc(c.title)}</span></li>`).join('')}</ol></section>`).join('')}` });

const ideaList = [...concepts.keys()].sort((a, b) => a.localeCompare(b));
layout({
  title: 'Ideas', path: '/ideas/', description: 'Every idea in the book and the chapters that explore it.', body: `
<header class="page-head"><p class="eyebrow">Index</p><h1>Ideas</h1><p class="lede">Every idea the book explores, and where it shows up. For a map of how they connect, see the <a href="/graph/">graph</a>.</p></header>
<ul class="idea-cloud">${ideaList.map((k) => `<li><a href="/ideas/${slugify(k)}/">${esc(k)}</a> <span>${concepts.get(k).length}</span></li>`).join('')}</ul>` });
for (const k of ideaList) {
  layout({
    title: k, path: `/ideas/${slugify(k)}/`, body: `
<header class="page-head"><p class="eyebrow"><a href="/ideas/">Ideas</a></p><h1>${esc(k)}</h1><p class="lede">Explored in ${concepts.get(k).length} chapter${concepts.get(k).length > 1 ? 's' : ''}.</p></header>
<ol class="chapter-list">${concepts.get(k).map(chapterItem).join('')}</ol>` });
}

for (const name of ['help', 'shelf', 'about']) {
  const { data, body } = page(name);
  layout({ title: data.title, path: `/${name}/`, body: `<article class="chapter"><header class="page-head"><h1>${esc(data.title)}</h1></header><div class="prose">${renderMarkdown(body)}</div></article>` });
}

const graphHtml = join(ROOT, 'graphify-out', 'graph.html');
const hasGraph = existsSync(graphHtml);
if (hasGraph) {
  mkdirSync(join(OUT, 'graph', 'map'), { recursive: true });
  // graphify's sidebar lets a long neighbour list spill over the Communities list
  // in short windows; scroll the info panel instead and keep room for the rest.
  const sidebarFix = '<style>#info-panel{flex:0 1 auto;overflow-y:auto;max-height:55%}#legend-wrap{min-height:120px}#stats{flex-shrink:0}</style>';
  writeFileSync(join(OUT, 'graph', 'map', 'index.html'), readFileSync(graphHtml, 'utf8').replace('</head>', `${sidebarFix}</head>`));
}
const report = join(ROOT, 'graphify-out', 'GRAPH_REPORT.md');
layout({
  title: 'Graph', path: '/graph/', description: 'A knowledge graph linking every idea, chapter and source in the book.', body: `
<header class="page-head"><p class="eyebrow">Knowledge graph</p><h1>How it all connects</h1><p class="lede">The whole book, its sources and its ideas as one network, built with graphify. Rebuilt as each phase is added.</p></header>
${hasGraph ? '<p class="actions"><a class="button" href="/graph/map/">Open the interactive graph</a></p><iframe class="graph-frame" src="/graph/map/" title="Interactive knowledge graph"></iframe>' : '<p class="muted">The graph has not been generated yet.</p>'}
${existsSync(report) ? `<details class="report"><summary>Read the graph report</summary><div class="prose">${renderMarkdown(readFileSync(report, 'utf8'))}</div></details>` : ''}` });

console.log(`Built ${written.length} chapters, ${book.phases.length} phases, ${posts.length} posts, ${ideaList.length} ideas into _site/`);
