import Fastify from 'fastify';
import cors from '@fastify/cors';
import websocket from '@fastify/websocket';
import fastifyStatic from '@fastify/static';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { skillRoutes } from './routes/skills.js';
import { manageRoutes } from './routes/manage.js';
import { versionRoutes } from './routes/versions.js';
import { trashRoutes } from './routes/trash.js';
import { syncRoutes } from './routes/sync.js';
import { localScanRoutes } from './routes/local-scan.js';
import { startWatcher } from './scanner/watcher.js';
import { invalidateCache } from './routes/skills.js';
import { fullScan } from './scanner/discovery.js';
import { purgeExpired as purgeExpiredTrash } from './trash/store.js';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export async function startServer() {
    const app = Fastify({ logger: false });
    await app.register(cors, { origin: true });
    await app.register(websocket);
    await app.register(skillRoutes);
    await app.register(manageRoutes);
    await app.register(versionRoutes);
    await app.register(trashRoutes);
    await app.register(syncRoutes);
    await app.register(localScanRoutes);
    app.get('/api/health', async () => ({ status: 'ok' }));
    const wsClients = new Set();
    app.register(async function (fastify) {
        fastify.get('/ws', { websocket: true }, (socket) => {
            wsClients.add(socket);
            socket.on('close', () => wsClients.delete(socket));
        });
    });
    function broadcast(data) {
        const msg = JSON.stringify(data);
        for (const ws of wsClients) {
            if (ws.readyState === 1) {
                ws.send(msg);
            }
        }
    }
    let debounceTimer = null;
    startWatcher((event) => {
        if (debounceTimer)
            clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
            invalidateCache();
            broadcast({ type: 'change', event });
        }, 500);
    });
    // Try several possible locations for the dist/web directory
    const candidates = [
        path.resolve(__dirname, '../web'),
        path.resolve(__dirname, '../../dist/web'),
        path.resolve(process.cwd(), 'dist/web'),
    ];
    const staticRoot = candidates.find((p) => {
        try {
            return (fs.existsSync(path.join(p, 'index.html')) &&
                fs.existsSync(path.join(p, 'assets')));
        }
        catch {
            return false;
        }
    });
    if (staticRoot) {
        await app.register(fastifyStatic, {
            root: staticRoot,
            prefix: '/',
            wildcard: false,
        });
        app.setNotFoundHandler((req, reply) => {
            if (req.url.startsWith('/api') || req.url.startsWith('/ws')) {
                reply.status(404).send({ error: 'Not found' });
                return;
            }
            reply.sendFile('index.html');
        });
    }
    if (!staticRoot) {
        console.warn('\n\x1b[33m⚠️  Frontend build not found. Running in API-only mode.\x1b[0m');
        console.warn('   Looked in:\n   - ' + candidates.join('\n   - '));
        console.warn('   Run `npm run build` in the package directory.\n');
    }
    async function listenWithRetry(startPort) {
        const maxAttempts = 5;
        for (let i = 0; i < maxAttempts; i++) {
            const port = startPort + i;
            try {
                await app.listen({ port, host: '127.0.0.1' });
                return port;
            }
            catch (err) {
                if (err?.code === 'EADDRINUSE' && i < maxAttempts - 1) {
                    console.warn(`\x1b[33m⚠️  Port ${port} in use, trying ${port + 1}...\x1b[0m`);
                    continue;
                }
                throw err;
            }
        }
        throw new Error(`All ports ${startPort}-${startPort + maxAttempts - 1} in use`);
    }
    const basePort = parseInt(process.env.PORT || '3456');
    const actualPort = await listenWithRetry(basePort);
    const url = `http://localhost:${actualPort}`;
    try {
        const removed = await purgeExpiredTrash();
        if (removed > 0) {
            console.log(`\x1b[90m🗑  Purged ${removed} expired trash entr${removed === 1 ? 'y' : 'ies'}\x1b[0m`);
        }
    }
    catch { }
    let scanSummary = '';
    try {
        const result = await fullScan();
        const paths = result.scannedPaths;
        const foundPaths = paths.filter((p) => p.count > 0);
        scanSummary =
            `\x1b[32m✅ Found ${result.stats.total} skills\x1b[0m ` +
                `(${foundPaths.length}/${paths.length} locations, ${result.durationMs}ms)`;
        if (result.stats.total === 0) {
            scanSummary += '\n\x1b[33m⚠️  No skills found. Run `curl ' + url + '/api/debug` to see scanned paths.\x1b[0m';
        }
    }
    catch (e) {
        scanSummary = `\x1b[31m❌ Initial scan failed: ${e?.message || e}\x1b[0m`;
    }
    console.log(`\n🚀 SkillManage running at \x1b[36m${url}\x1b[0m`);
    if (staticRoot) {
        console.log(`🌐 Web UI:   \x1b[36m${url}\x1b[0m`);
    }
    console.log(`🔍 Debug:    \x1b[36m${url}/api/debug\x1b[0m`);
    console.log(scanSummary);
    console.log(`👀 File watcher active`);
    return { port: actualPort, url, hasUI: !!staticRoot };
}
// Standalone mode: run directly via node / tsx (non-Electron)
const isElectron = !!process.versions?.electron || !!process.env.ELECTRON;
if (!isElectron) {
    try {
        const { url, hasUI } = await startServer();
        if (hasUI && process.env.SKILL_MANAGE_NO_OPEN !== '1') {
            const { exec } = await import('child_process');
            const cmd = process.platform === 'darwin' ? 'open'
                : process.platform === 'win32' ? 'start'
                    : 'xdg-open';
            exec(`${cmd} ${url}`, () => { });
        }
    }
    catch (err) {
        console.error('\x1b[31m❌ Failed to start server:\x1b[0m', err);
        process.exit(1);
    }
}
