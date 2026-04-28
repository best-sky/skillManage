/**
 * Minimal GitHub REST client. Only the calls sync actually needs.
 * Uses the built-in fetch (Node 20+).
 */
const API_BASE = 'https://api.github.com';
function headers(token) {
    return {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'skill-hub',
    };
}
export async function validateRepo(owner, name, token) {
    const url = `${API_BASE}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`;
    let res;
    try {
        res = await fetch(url, { headers: headers(token) });
    }
    catch (e) {
        return { ok: false, reason: 'network', message: e?.message || 'network error' };
    }
    if (res.status === 401) {
        return { ok: false, reason: 'bad_token', message: 'Token 无效或已过期' };
    }
    if (res.status === 404) {
        return {
            ok: false,
            reason: 'not_found',
            message: '仓库不存在,或 token 没有访问权限(检查仓库名与 token 的 repo scope)',
        };
    }
    if (!res.ok) {
        return { ok: false, reason: 'unknown', message: `GitHub API ${res.status}: ${await res.text()}` };
    }
    const data = (await res.json());
    const canPush = Boolean(data?.permissions?.push);
    if (!canPush) {
        return {
            ok: false,
            reason: 'no_push',
            message: 'Token 有效,但对该仓库没有写权限。请使用带 repo scope(或 Fine-grained: Contents: Read & Write)的 token。',
        };
    }
    return {
        ok: true,
        repo: {
            fullName: data.full_name,
            defaultBranch: data.default_branch || 'main',
            private: Boolean(data.private),
            canPush: true,
            htmlUrl: data.html_url,
        },
    };
}
