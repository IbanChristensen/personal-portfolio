import { createServer, build, loadEnv } from 'vite';
import { cpSync, rmSync, writeFileSync } from 'node:fs';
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
const env = loadEnv(dev ? 'development' : 'production', root, '');
rmSync(staging, { recursive: true, force: true });
const { inputs, indexable, routes, siteUrl } = generate(staging, env);

const rewriteRoutes = server => {
  server.middlewares.use((req, res, next) => {
    const path = req.url?.split('?')[0];
    if (path === '/projects' || !path?.startsWith('/projects/')) return next();
    if (routes.includes(`${path}/`)) {
      res.writeHead(308, { Location: `${path}/` });
      res.end();
      return;
    }
    if (!routes.includes(path)) res.statusCode = 404;
    req.url = routes.includes(path) ? `/.site${path}index.html` : '/.site/404.html';
    next();
  });
  server.middlewares.use((req, res, next) => {
    if (req.url?.split('?')[0] === '/') req.url = '/.site/index.html';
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
  await build({ root, configFile: false, build: { outDir: output, rollupOptions: { input: inputs } } });
  cpSync(`${output}/.site`, output, { recursive: true });
  rmSync(`${output}/.site`, { recursive: true });
  writeFileSync(`${output}/robots.txt`, indexable ? `User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n` : 'User-agent: *\nDisallow: /\n');
  writeFileSync(`${output}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${siteUrl ? routes.map(path => `<url><loc>${escape(siteUrl + path)}</loc></url>`).join('') : ''}</urlset>\n`);
}
