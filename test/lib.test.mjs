import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseFrontMatter, renderMarkdown, relativize, wordCount, slugify } from '../scripts/lib.mjs';

test('parseFrontMatter reads flat keys and strips quotes', () => {
  const { data, body } = parseFrontMatter('---\ntitle: "Hi: there"\nphase: 1\n---\nBody text\n');
  assert.deepEqual(data, { title: 'Hi: there', phase: '1' });
  assert.equal(body, 'Body text\n');
});

test('parseFrontMatter leaves files without front matter alone', () => {
  assert.deepEqual(parseFrontMatter('# Just text'), { data: {}, body: '# Just text' });
});

test('renderMarkdown turns marked blockquotes into labelled boxes', () => {
  const html = renderMarkdown('> [!EVIDENCE]\n> A finding.\n');
  assert.match(html, /<aside class="box box-evidence"><p class="box-label">Evidence<\/p><p>A finding\.<\/p>\s*<\/aside>/);
});

test('renderMarkdown handles a box that starts with a list and leaves no empty paragraph', () => {
  const html = renderMarkdown('> [!ASK]\n> - one\n> - two\n');
  assert.match(html, /box-ask/);
  assert.match(html, /<li>one<\/li>/);
  assert.doesNotMatch(html, /<p>\s*<\/p>/);
  assert.doesNotMatch(html, /\[!ASK\]/);
});

test('renderMarkdown keeps ordinary blockquotes', () => {
  assert.match(renderMarkdown('> plain quote\n'), /<blockquote>/);
});

test('relativize rewrites root links by depth and ignores protocol-relative ones', () => {
  assert.equal(relativize('<a href="/help/">', 0), '<a href="./help/">');
  assert.equal(relativize('<a href="/help/"><img src="/a.png">', 2), '<a href="../../help/"><img src="../../a.png">');
  assert.equal(relativize('<a href="//cdn.example/x">', 2), '<a href="//cdn.example/x">');
});

test('wordCount ignores markdown syntax and comments', () => {
  assert.equal(wordCount('## Hello, world!\n> [!ASK]\n<!-- hidden note -->\n- it\'s **fine**'), 4);
});

test('slugify makes URL-safe slugs', () => {
  assert.equal(slugify('Double empathy problem'), 'double-empathy-problem');
  assert.equal(slugify('evidence vs interpretation'), 'evidence-vs-interpretation');
});
