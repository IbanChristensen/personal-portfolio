import { Marked } from 'marked';

export const escape = value => String(value ?? '').replace(/[&<>"']/g, char =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

// Content can link to site paths, fragments, HTTPS sites, or approved contact addresses.
export function allowedUrl(value, { media = false } = {}) {
  if (typeof value !== 'string' || !value || /[\u0000-\u0020\u007f\\]/u.test(value)) return false;
  if (value.startsWith('/')) {
    if (value.startsWith('//')) return false;
    const url = new URL(value, 'https://local.invalid');
    return url.origin === 'https://local.invalid' && (!media || (
      value.startsWith('/media/') && url.pathname === value &&
      /^[A-Za-z0-9/_.-]+$/.test(value)
    ));
  }
  if (media) return false;
  if (value.startsWith('#')) return true;
  if (/^mailto:[^?@]+@[^?@]+$/i.test(value)) return true;
  if (!value.startsWith('https://')) return false;
  try {
    const url = new URL(value);
    return Boolean(url.hostname && !url.username && !url.password);
  } catch {
    return false;
  }
}

export function contentUrl(value, options) {
  if (!allowedUrl(value, options)) throw new Error('Disallowed content URL. Check the content manifest.');
  return escape(value);
}

export function mediaSrcset(value) {
  return value.split(',').map(entry => {
    const [url, size, extra] = entry.trim().split(/\s+/);
    if (extra || !/^(?:[1-9]\d*w|[1-9]\d*(?:\.\d+)?x)$/.test(size ?? '')) {
      throw new Error('Invalid media srcset descriptor.');
    }
    return `${contentUrl(url, { media: true })} ${size}`;
  }).join(', ');
}

const markdown = new Marked({
  renderer: {
    html({ text }) { return escape(text); }
  },
  walkTokens(token) {
    if (token.type === 'link' || token.type === 'image') {
      contentUrl(token.href, { media: token.type === 'image' });
    }
  }
});
export const renderMarkdown = value => markdown.parse(value.trim());
