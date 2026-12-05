// Pure helpers shared by the build, the checks and the tests. No file I/O here.
import { marked } from 'marked';

const BOX_LABELS = { ASK: 'Ask', EVIDENCE: 'Evidence', READING: 'Reading', PAUSE: 'Pause' };

/**
 * Split a Markdown file into its `---` front matter and body.
 * Only flat `key: value` pairs are supported; surrounding quotes are stripped.
 * @param {string} text Raw file contents.
 * @returns {{data: Record<string, string>, body: string}}
 */
export function parseFrontMatter(text) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text);
  if (!match) return { data: {}, body: text };
  const data = {};
  for (const line of match[1].split(/\r?\n/)) {
    const pair = /^(\w+):\s*(.*)$/.exec(line);
    if (pair) data[pair[1]] = pair[2].replace(/^"(.*)"$/, '$1');
  }
  return { data, body: text.slice(match[0].length) };
}

/**
 * Render book Markdown to HTML, turning `> [!ASK]`-style blockquotes into
 * labelled boxes (ASK, EVIDENCE, READING, PAUSE). Other blockquotes are untouched.
 * @param {string} md Markdown source.
 * @returns {string} HTML.
 */
export function renderMarkdown(md) {
  const html = marked.parse(md, { gfm: true });
  return html.replace(/<blockquote>\s*<p>\[!(ASK|EVIDENCE|READING|PAUSE)\]\s*([\s\S]*?)<\/blockquote>/g,
    (_, kind, inner) => {
      const body = `<p>${inner}`.replace(/<p>\s*<\/p>\s*/g, '');
      return `<aside class="box box-${kind.toLowerCase()}"><p class="box-label">${BOX_LABELS[kind]}</p>${body}</aside>`;
    });
}

/**
 * Rewrite root-relative links (`href="/x"`, `src="/x"`) so they work from a page
 * `depth` folders below the site root, e.g. under a GitHub Pages project path.
 * Protocol-relative `//host` links are left alone.
 * @param {string} html Page HTML.
 * @param {number} depth Folder depth of the page (0 for the site root).
 * @returns {string} HTML with relative links.
 */
export function relativize(html, depth) {
  const prefix = depth === 0 ? './' : '../'.repeat(depth);
  return html.replace(/(href|src)="\/(?!\/)/g, `$1="${prefix}`);
}

/**
 * Count words in Markdown, ignoring HTML comments and Markdown syntax characters.
 * @param {string} md Markdown source.
 * @returns {number}
 */
export function wordCount(md) {
  const words = md.replace(/<!--[\s\S]*?-->/g, ' ').replace(/\[![A-Z]+\]/g, ' ').replace(/[#>*_`|\[\]()!-]/g, ' ').match(/[\p{L}\p{N}']+/gu);
  return words ? words.length : 0;
}

/** Escape text for safe use inside HTML. */
export function esc(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

/** Turn a concept name into a URL slug ("Double empathy problem" -> "double-empathy-problem"). */
export function slugify(text) {
  return text.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
}

/** Pages are estimated at 300 words, a common figure for a printed paperback page. */
export const WORDS_PER_PAGE = 300;
