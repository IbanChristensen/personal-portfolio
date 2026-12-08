import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allowedUrl, mediaSrcset, renderMarkdown } from '../scripts/content-safety.mjs';

test('content URL policy accepts intended destinations and rejects malformed data', () => {
  for (const url of ['https://example.test/a', '/experience/#honors', '#main', 'mailto:hello@example.test']) assert.ok(allowedUrl(url));
  for (const url of ['', null, {}, 42, ' https://example.test', '//example.test', 'http://example.test', 'https://', 'https://name@example.test', 'unsupported:example', '/a\\b']) {
    assert.equal(allowedUrl(url), false);
  }
  assert.equal(allowedUrl('/media/../private.pdf', { media: true }), false);
  assert.equal(allowedUrl('https://example.test/a.webp', { media: true }), false);
  assert.equal(mediaSrcset('/media/a.webp 400w, /media/b.webp 800w'), '/media/a.webp 400w, /media/b.webp 800w');
  assert.throws(() => mediaSrcset('/media/a.webp bogus'));
});

test('Markdown preserves text and ordinary links while escaping unexpected HTML', () => {
  const input = 'Résumé — 東京 <example>\n\n[About](/#main)\n\n' + 'x'.repeat(4096);
  const result = renderMarkdown(input);
  assert.match(result, /Résumé — 東京 &lt;example&gt;/u);
  assert.match(result, /href="\/#main"/);
  assert.throws(() => renderMarkdown('[Example](unsupported:example)'));
});
