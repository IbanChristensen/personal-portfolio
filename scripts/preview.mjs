import { existsSync, readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { preview } from 'vite';

const { values: options } = parseArgs({ options: {
  host: { type: 'string' }, port: { type: 'string' }, strictPort: { type: 'boolean' }
} });
const additionalHost = process.env.PORTFOLIO_PREVIEW_HOST;
const notFound = readFileSync(new URL('../dist/404.html', import.meta.url), 'utf8');
const server = await preview({
  configFile: false,
  appType: 'mpa',
  preview: {
    host: options.host ?? '127.0.0.1',
    port: Number(options.port ?? 4173),
    strictPort: options.strictPort ?? true,
    allowedHosts: additionalHost ? [additionalHost] : []
  },
  plugins: [{
    name: 'portfolio-preview-404',
    configurePreviewServer(previewServer) {
      return () => previewServer.middlewares.use((req, res, next) => {
        const pathname = req.url?.split('?')[0];
        if (pathname && /^\/(projects\/[a-z0-9-]+\/)?index\.html$/.test(pathname)
          && existsSync(new URL(`../dist${pathname}`, import.meta.url))) return next();
        res.statusCode = 404;
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.end(req.method === 'HEAD' ? undefined : notFound);
      });
    }
  }]
});
server.printUrls();
