import fs from 'fs/promises';
import path from 'path';
import os from 'os';
import { allAgentGlobalAbsPaths } from '../scanner/agents.js';
import { fullScan } from '../scanner/discovery.js';
import { getCachedResult, invalidateCache } from './skills.js';
const homedir = os.homedir();
const CONFIG_DIR = path.join(homedir, '.skillManage');
const CONFIG_FILE = path.join(CONFIG_DIR, 'local-scan.json');
function getDefaultConfig() {
    return {
        customPaths: [],
        enableDefaultPaths: true,
    };
}
function getDefaultScanPaths() {
    const paths = [];
    const seen = new Set();
    for (const { agent, path: absPath } of allAgentGlobalAbsPaths(homedir)) {
        if (seen.has(absPath))
            continue;
        seen.add(absPath);
        paths.push({
            path: absPath,
            label: `${agent.name} (全局)`,
            agent: agent.id,
        });
    }
    const pluginRoot = path.join(homedir, '.claude', 'plugins');
    paths.push({
        path: pluginRoot,
        label: 'Claude 插件（递归扫描）',
        agent: 'claude-code',
    });
    const cursorSkillsExtra = path.join(homedir, '.cursor', 'skills-cursor');
    paths.push({
        path: cursorSkillsExtra,
        label: 'Cursor Skills (extra)',
        agent: 'cursor',
    });
    return paths;
}
async function loadConfig() {
    try {
        const raw = await fs.readFile(CONFIG_FILE, 'utf-8');
        const parsed = JSON.parse(raw);
        return {
            customPaths: Array.isArray(parsed.customPaths) ? parsed.customPaths : [],
            enableDefaultPaths: parsed.enableDefaultPaths !== false,
        };
    }
    catch {
        return getDefaultConfig();
    }
}
async function saveConfig(config) {
    await fs.mkdir(CONFIG_DIR, { recursive: true });
    await fs.writeFile(CONFIG_FILE, JSON.stringify(config, null, 2), 'utf-8');
}
async function countSkillsRecursive(dir, maxDepth = 5) {
    let count = 0;
    async function walk(currentDir, depth) {
        if (depth > maxDepth)
            return;
        let names;
        try {
            names = await fs.readdir(currentDir);
        }
        catch {
            return;
        }
        for (const name of names) {
            if (name === 'node_modules' || name.startsWith('.git'))
                continue;
            const entryPath = path.join(currentDir, name);
            let isDir = false;
            try {
                const stat = await fs.stat(entryPath);
                isDir = stat.isDirectory();
            }
            catch {
                continue;
            }
            if (!isDir)
                continue;
            const skillMd = path.join(entryPath, 'SKILL.md');
            try {
                await fs.access(skillMd);
                count++;
            }
            catch {
                await walk(entryPath, depth + 1);
            }
        }
    }
    await walk(dir, 0);
    return count;
}
async function checkPathStatus(p) {
    try {
        const stat = await fs.stat(p);
        if (!stat.isDirectory())
            return { path: p, exists: false, skillCount: 0 };
        let directCount = 0;
        const entries = await fs.readdir(p, { withFileTypes: true });
        for (const entry of entries) {
            if (!entry.isDirectory())
                continue;
            const skillMd = path.join(p, entry.name, 'SKILL.md');
            try {
                await fs.access(skillMd);
                directCount++;
            }
            catch { }
        }
        if (directCount > 0) {
            return { path: p, exists: true, skillCount: directCount };
        }
        const recursiveCount = await countSkillsRecursive(p);
        return { path: p, exists: true, skillCount: recursiveCount };
    }
    catch {
        return { path: p, exists: false, skillCount: 0 };
    }
}
export async function localScanRoutes(app) {
    app.get('/api/local-scan/config', async () => {
        const config = await loadConfig();
        return { ok: true, config };
    });
    app.put('/api/local-scan/config', async (req) => {
        const current = await loadConfig();
        const body = req.body;
        if (body.customPaths !== undefined) {
            current.customPaths = body.customPaths.map((p) => p.startsWith('~') ? path.join(homedir, p.slice(1)) : p);
        }
        if (body.enableDefaultPaths !== undefined) {
            current.enableDefaultPaths = body.enableDefaultPaths;
        }
        await saveConfig(current);
        return { ok: true, config: current };
    });
    app.get('/api/local-scan/default-paths', async () => {
        const paths = getDefaultScanPaths();
        return { ok: true, paths };
    });
    app.get('/api/local-scan/status', async () => {
        const config = await loadConfig();
        const defaultPaths = getDefaultScanPaths();
        const pathsToCheck = [];
        if (config.enableDefaultPaths) {
            for (const dp of defaultPaths) {
                pathsToCheck.push({ path: dp.path, label: dp.label });
            }
        }
        for (const cp of config.customPaths) {
            pathsToCheck.push({ path: cp, label: '自定义' });
        }
        const uniqueMap = new Map();
        for (const p of pathsToCheck) {
            if (!uniqueMap.has(p.path))
                uniqueMap.set(p.path, p.label);
        }
        const results = await Promise.all(Array.from(uniqueMap.entries()).map(async ([p, label]) => {
            const status = await checkPathStatus(p);
            return { ...status, label };
        }));
        const totalSkills = results.reduce((sum, r) => sum + r.skillCount, 0);
        const existingPaths = results.filter((r) => r.exists).length;
        return {
            ok: true,
            totalPaths: results.length,
            existingPaths,
            totalSkills,
            details: results,
        };
    });
    app.get('/api/local-scan/scan-result', async () => {
        let cached = getCachedResult();
        if (!cached) {
            cached = await fullScan();
        }
        const byLocation = {
            global: [],
            plugin: [],
            project: [],
            extra: [],
        };
        for (const sp of cached.scannedPaths) {
            const group = sp.label.startsWith('global:') ? 'global'
                : sp.label.startsWith('plugin:') ? 'plugin'
                    : sp.label.startsWith('project:') ? 'project'
                        : 'extra';
            if (sp.count > 0 || sp.exists) {
                byLocation[group].push({
                    path: sp.path,
                    label: sp.label,
                    count: sp.count,
                    exists: sp.exists,
                });
            }
        }
        return {
            ok: true,
            totalSkills: cached.stats.total,
            globalSkills: cached.stats.global,
            projectSkills: cached.stats.project,
            byAgent: cached.stats.byAgent,
            bySource: cached.stats.bySource,
            durationMs: cached.durationMs,
            scannedLocations: byLocation,
            totalScannedPaths: cached.scannedPaths.length,
            foundPaths: cached.scannedPaths.filter((p) => p.count > 0).length,
        };
    });
    app.post('/api/local-scan/add-path', async (req) => {
        const config = await loadConfig();
        let newPath = req.body.path;
        if (newPath.startsWith('~')) {
            newPath = path.join(homedir, newPath.slice(1));
        }
        newPath = path.resolve(newPath);
        if (config.customPaths.includes(newPath)) {
            return { ok: false, error: '路径已存在' };
        }
        config.customPaths.push(newPath);
        await saveConfig(config);
        invalidateCache();
        return { ok: true, config };
    });
    app.post('/api/local-scan/remove-path', async (req) => {
        const config = await loadConfig();
        const target = req.body.path;
        config.customPaths = config.customPaths.filter((p) => p !== target);
        await saveConfig(config);
        invalidateCache();
        return { ok: true, config };
    });
}
