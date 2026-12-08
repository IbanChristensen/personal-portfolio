import { createServer, build, loadEnv } from 'vite';
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { generate, escape } from './render.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = `${root}dist`;
const staging = `${root}.site`;
const { values: options } = parseArgs({ options: {
  dev: { type: 'boolean' }, host: { type: 'string' }, port: { type: 'string' }, strictPort: { type: 'boolean' }
} });
const dev = options.dev;
const env = { ...loadEnv(dev ? 'development' : 'production', root, ''), DEV_SERVER: dev };
rmSync(staging, { recursive: true, force: true });
const { inputs, indexable, routes, siteUrl, base, aliases, reviewMedia } = generate(staging, env);

const rewriteRoutes = server => {
  server.middlewares.use((req, res, next) => {
    const path = req.url?.split('?')[0];
    if (!path || !/^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)*\/?)?$/.test(path) || path.startsWith('/media/') || path.startsWith('/fonts/')) return next();
    if (routes.includes(`${path}/`)) {
      res.writeHead(308, { Location: `${path}/` });
      res.end();
      return;
    }
    if (!routes.includes(path)) res.statusCode = 404;
    req.url = routes.includes(path) ? `/.site${path}index.html` : '/.site/404.html';
    next();
  });

};

if (dev) {
  const server = await createServer({
    root, configFile: false, appType: 'mpa',
    server: {
      host: options.host ?? '0.0.0.0',
      port: Number(options.port ?? process.env.PORT ?? 3000),
      strictPort: options.strictPort ?? true,
      allowedHosts: ['.preview.chatgpt.site']
    },
    plugins: [{
      name: 'portfolio-pages',
      configureServer: rewriteRoutes,
      handleHotUpdate({file, server}) {
        if (!file.startsWith(`${root}content/`)) return;
        const updated = generate(staging, env);
        routes.splice(0, routes.length, ...updated.routes);
        server.ws.send({ type: 'full-reload' });
        return [];
      }
    }]
  });
  await server.listen();
  server.printUrls();
} else {
  await build({ root, base, configFile: false, build: { outDir: output, rollupOptions: { input: inputs } } });
  cpSync(`${output}/.site`, output, { recursive: true });
  rmSync(`${output}/.site`, { recursive: true });
  if (base !== '/') {
    for (const route of [...routes, '/404.html']) {
      const file = `${output}${route}${route.endsWith('/') ? 'index.html' : ''}`;
      const withBase = path => path.startsWith('/') && !path.startsWith('//') && !path.startsWith(base)
        ? base + path.slice(1)
        : path;
      const html = readFileSync(file, 'utf8').replace(
        /\b(href|src|poster|srcset)=(["'])(.*?)\2/g,
        (match, attribute, quote, value) => {
          const url = attribute === 'srcset'
            ? value.replace(/(^|,\s*)(\/[^\s,]+)/g, (_, separator, path) => separator + withBase(path))
            : withBase(value);
          return `${attribute}=${quote}${url}${quote}`;
        }
      );
      writeFileSync(file, html);
    }
  }
  for (const path of reviewMedia) rmSync(`${output}${path}`, { force: true });
  writeFileSync(`${output}/.nojekyll`, '');
  // A project-subpath robots.txt does not control the origin. Avoid publishing a misleading policy there.
  if (base === '/') {
    const training = "User-agent: GPTBot\nDisallow: /\n\n";
    writeFileSync(`${output}/robots.txt`, training + (indexable
      ? `User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n`
      : 'User-agent: *\nDisallow: /\n'));
  }
  writeFileSync(`${output}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${siteUrl ? routes.filter(path => !aliases.includes(path)).map(path => `<url><loc>${escape(siteUrl + path)}</loc></url>`).join('') : ''}</urlset>\n`);
}
