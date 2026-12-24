/* ==========================================================================
   GitHub Direct Sync Engine (Zero-Backend Auto-Commit via GitHub Contents API)
   - Reads live data/user-state.json directly from GitHub (bypasses Pages cache)
   - Auto-commits edits with 1.5s debounce, SHA conflict retry & explicit errors
   - Uploads local custom logos as real files into assets/custom/
   - Token is stored ONLY in user's browser localStorage (never in repo files)
   ========================================================================== */

(function (global) {
  'use strict';

  const CONFIG_STORAGE_KEY = 'phsa_github_sync_config_v1';
  const SESSION_PREVIEW_KEY = 'phsa_github_asset_previews_v1';

  function detectDefaultRepo() {
    let owner = 'zhang-nagato';
    let repo = 'Travel';
    let subDir = 'hotel-stay-dashboard';

    try {
      const host = (global.location && global.location.hostname) || '';
      const path = (global.location && global.location.pathname) || '';
      if (host.endsWith('.github.io')) {
        const hostOwner = host.slice(0, -'.github.io'.length);
        if (hostOwner) owner = hostOwner;
        const parts = path.split('/').filter(Boolean);
        if (parts.length >= 1) repo = parts[0];
        if (parts.length >= 2) {
          const rest = parts.slice(1);
          if (rest.length && rest[rest.length - 1].endsWith('.html')) rest.pop();
          subDir = rest.join('/');
        }
      }
    } catch (e) {}

    const prefix = subDir ? `${subDir}/` : '';
    return {
      owner,
      repo,
      branch: 'main',
      dataPath: `${prefix}data/user-state.json`,
      assetsDir: `${prefix}assets/custom`,
      token: '',
      autoSync: true
    };
  }

  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(binary);
  }

  function base64ToUtf8(b64) {
    const clean = String(b64 || '').replace(/\s+/g, '');
    const binary = atob(clean);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return new TextDecoder('utf-8').decode(bytes);
  }

  function arrayBufferToBase64(buf) {
    const bytes = new Uint8Array(buf);
    let binary = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(binary);
  }

  function encodeGitHubPath(filePath) {
    return String(filePath || '')
      .replace(/^\/+/, '')
      .split('/')
      .map(seg => encodeURIComponent(seg))
      .join('/');
  }

  function formatApiError(status, body) {
    const msg = (body && body.message) ? body.message : `HTTP ${status}`;
    if (status === 401) return 'Token 无效或已过期，请重新生成 Fine-grained Token';
    if (status === 403) {
      if (/rate limit/i.test(msg)) return 'GitHub 匿名 API 访问频率受限，配置 Token 可解除限制';
      return 'Token 权限不足，请确认已勾选该仓库的 Contents: Read and write 权限';
    }
    if (status === 404) return '未找到仓库或目标路径，请检查 Owner / Repo 及 Token 授权仓库范围';
    if (status === 409) return '远端文件版本冲突（409），请重试同步';
    if (status === 422) return `提交参数校验失败（422）：${msg}`;
    return msg;
  }

  function createGitHubSync(store, hooks) {
    const callbacks = hooks || {};
    const defaults = detectDefaultRepo();

    function loadConfig() {
      try {
        const raw = global.localStorage.getItem(CONFIG_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          return Object.assign({}, defaults, parsed, {
            owner: (parsed.owner || defaults.owner).trim(),
            repo: (parsed.repo || defaults.repo).trim(),
            branch: (parsed.branch || defaults.branch).trim(),
            dataPath: (parsed.dataPath || defaults.dataPath).trim().replace(/^\/+/, ''),
            assetsDir: (parsed.assetsDir || defaults.assetsDir).trim().replace(/^\/+|\/+$/g, ''),
            token: String(parsed.token || '').trim(),
            autoSync: parsed.autoSync !== false
          });
        }
      } catch (e) {}
      return Object.assign({}, defaults);
    }

    let config = loadConfig();

    const sessionPreviews = (() => {
      try {
        const raw = global.sessionStorage.getItem(SESSION_PREVIEW_KEY);
        return raw ? JSON.parse(raw) : {};
      } catch (e) {
        return {};
      }
    })();

    const syncState = {
      status: config.token ? 'idle' : 'readonly', // 'readonly' | 'idle' | 'pulling' | 'pending' | 'syncing' | 'synced' | 'error'
      message: config.token ? '已配置 GitHub 同步' : '只读模式（未绑定 Token）',
      remoteSha: null,
      lastSyncedAt: null,
      lastCommitUrl: null,
      lastError: null
    };

    const listeners = new Set();
    let debounceTimer = null;
    let inFlightPush = false;
    let queuedPushReason = null;

    function notifySync() {
      const snap = getStatus();
      listeners.forEach(fn => {
        try { fn(snap); } catch (e) {}
      });
    }

    function setSyncState(patch) {
      Object.assign(syncState, patch);
      notifySync();
    }

    function subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    }

    function getConfig() {
      return Object.assign({}, config);
    }

    function isConnected() {
      return Boolean(config.token && config.owner && config.repo);
    }

    function getStatus() {
      return Object.assign({}, syncState, {
        connected: isConnected(),
        autoSync: config.autoSync,
        owner: config.owner,
        repo: config.repo,
        branch: config.branch,
        dataPath: config.dataPath
      });
    }

    function saveConfig(patch) {
      config = Object.assign({}, config, patch || {});
      config.owner = String(config.owner || defaults.owner).trim();
      config.repo = String(config.repo || defaults.repo).trim();
      config.branch = String(config.branch || 'main').trim();
      config.dataPath = String(config.dataPath || defaults.dataPath).trim().replace(/^\/+/, '');
      if (patch && patch.dataPath && !patch.assetsDir) {
        const derived = config.dataPath.replace(/\/?data\/[^/]+$/, '/assets/custom').replace(/^\/+/, '');
        config.assetsDir = derived !== config.dataPath ? derived : defaults.assetsDir;
      } else {
        config.assetsDir = String(config.assetsDir || defaults.assetsDir).trim().replace(/^\/+|\/+$/g, '');
      }
      config.token = String(config.token || '').trim();
      config.autoSync = config.autoSync !== false;

      try {
        global.localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(config));
      } catch (err) {
        if (callbacks.onToast) callbacks.onToast('保存 GitHub 同步配置失败：浏览器拒绝写入本地存储');
      }

      if (!isConnected()) {
        setSyncState({
          status: 'readonly',
          message: '只读模式（未绑定 Token）',
          lastError: null
        });
      } else if (syncState.status === 'readonly') {
        setSyncState({
          status: 'idle',
          message: '已连接 GitHub 仓库',
          lastError: null
        });
      } else {
        notifySync();
      }
      return getConfig();
    }

    function clearToken() {
      if (debounceTimer) {
        clearTimeout(debounceTimer);
        debounceTimer = null;
      }
      saveConfig({ token: '' });
    }

    function buildHeaders(useAuth, customToken) {
      const headers = {
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28'
      };
      const tok = customToken !== undefined ? customToken : config.token;
      if (useAuth && tok) {
        headers.Authorization = `Bearer ${tok}`;
      }
      return headers;
    }

    async function githubRequest(url, options) {
      const resp = await fetch(url, Object.assign({ cache: 'no-store' }, options || {}));
      let body = null;
      const text = await resp.text();
      if (text) {
        try { body = JSON.parse(text); } catch (e) { body = { message: text }; }
      }
      return { ok: resp.ok, status: resp.status, body };
    }

    async function testConnection(tempCfg) {
      const cfg = Object.assign({}, config, tempCfg || {});
      if (!cfg.owner || !cfg.repo) throw new Error('请填写完整的仓库 Owner 和 Repo 名称');
      if (!cfg.token) throw new Error('请填写 Fine-grained Personal Access Token');

      const repoUrl = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}`;
      const res = await githubRequest(repoUrl, {
        method: 'GET',
        headers: buildHeaders(true, cfg.token)
      });
      if (!res.ok) {
        throw new Error(formatApiError(res.status, res.body));
      }
      const perms = (res.body && res.body.permissions) || {};
      if (perms.push === false) {
        throw new Error('该 Token 仅有只读权限，请为该仓库开启 Contents: Read and write 权限');
      }
      return {
        ok: true,
        fullName: res.body.full_name,
        defaultBranch: res.body.default_branch || 'main',
        isPrivate: Boolean(res.body.private),
        canPush: perms.push !== false
      };
    }

    async function fetchRemoteFileMeta(filePath, useAuth) {
      const encoded = encodeGitHubPath(filePath);
      const url = `https://api.github.com/repos/${encodeURIComponent(config.owner)}/${encodeURIComponent(config.repo)}/contents/${encoded}?ref=${encodeURIComponent(config.branch)}&_t=${Date.now()}`;
      const res = await githubRequest(url, {
        method: 'GET',
        headers: buildHeaders(useAuth)
      });
      return res;
    }

    async function pullFromGitHub(opts) {
      const options = opts || {};
      const isHttp = global.location && (global.location.protocol === 'http:' || global.location.protocol === 'https:');
      if (!isHttp && !isConnected() && !options.force) {
        return { skipped: true };
      }

      const prevStatus = syncState.status;
      setSyncState({
        status: 'pulling',
        message: '正在读取仓库最新数据...',
        lastError: null
      });

      let remoteData = null;
      let remoteSha = null;
      let source = 'github-api';

      try {
        // 1. Live read via GitHub Contents API (zero GitHub Pages CDN delay!)
        const res = await fetchRemoteFileMeta(config.dataPath, isConnected());
        if (res.ok && res.body && res.body.content) {
          remoteSha = res.body.sha || null;
          remoteData = JSON.parse(base64ToUtf8(res.body.content));
        } else if (res.status === 404) {
          // File not yet created in repo
          remoteSha = null;
          remoteData = null;
        } else {
          // Fallback to same-origin static JSON if anonymous API rate-limited
          if (!isConnected() && isHttp) {
            source = 'static-fallback';
            const fallbackResp = await fetch(`data/user-state.json?_t=${Date.now()}`, { cache: 'no-store' });
            if (fallbackResp.ok) {
              remoteData = await fallbackResp.json();
            } else {
              throw new Error(formatApiError(res.status, res.body));
            }
          } else {
            throw new Error(formatApiError(res.status, res.body));
          }
        }
      } catch (err) {
        const errMsg = err && err.message ? err.message : '读取远端数据失败';
        setSyncState({
          status: options.silent ? (isConnected() ? prevStatus : 'readonly') : 'error',
          message: options.silent ? (isConnected() ? '已连接（离线读取本地缓存）' : '只读模式（本地缓存）') : '拉取失败',
          lastError: errMsg
        });
        if (!options.silent && callbacks.onToast) {
          callbacks.onToast(`从 GitHub 拉取失败：${errMsg}`);
        }
        return { ok: false, error: errMsg };
      }

      if (remoteSha) syncState.remoteSha = remoteSha;

      if (!remoteData || typeof remoteData !== 'object') {
        setSyncState({
          status: isConnected() ? 'idle' : 'readonly',
          message: isConnected() ? '仓库尚未初始化 user-state.json' : '只读模式（使用内置快照）',
          lastError: null
        });
        return { ok: true, applied: false, empty: true };
      }

      const localMeta = store.getSyncMeta();
      const remoteTs = remoteData.updatedAt ? Date.parse(remoteData.updatedAt) : 0;
      const localTs = localMeta.updatedAt ? Date.parse(localMeta.updatedAt) : 0;

      const shouldApply = Boolean(
        options.force ||
        !localMeta.dirty ||
        !localTs ||
        (remoteTs && remoteTs >= localTs)
      );

      if (shouldApply) {
        store.applyRemoteState(remoteData, {
          remoteSha: remoteSha || localMeta.lastSyncedSha,
          updatedAt: remoteData.updatedAt || new Date().toISOString()
        });
        setSyncState({
          status: isConnected() ? 'synced' : 'readonly',
          message: isConnected() ? '已同步最新仓库数据' : '已加载云端最新数据（只读）',
          remoteSha: remoteSha || syncState.remoteSha,
          lastSyncedAt: remoteData.updatedAt || new Date().toISOString(),
          lastError: null
        });
        if (!options.silent && callbacks.onToast) {
          callbacks.onToast('已从 GitHub 拉取最新档案数据');
        }
        return { ok: true, applied: true, source };
      }

      // Local has newer unsynced edits
      setSyncState({
        status: isConnected() ? 'pending' : 'readonly',
        message: isConnected() ? '本地有未推送的新修改' : '本地有未同步修改（绑定 Token 可自动推送）',
        remoteSha: remoteSha || syncState.remoteSha,
        lastError: null
      });
      if (isConnected() && config.autoSync) {
        schedulePush('sync local edits');
      }
      return { ok: true, applied: false, localNewer: true };
    }

    function schedulePush(reason) {
      if (!isConnected() || !config.autoSync) return;
      queuedPushReason = reason || 'update dashboard data';
      setSyncState({
        status: 'pending',
        message: '等待自动同步...',
        lastError: null
      });
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        debounceTimer = null;
        const r = queuedPushReason || 'update dashboard data';
        queuedPushReason = null;
        pushToGitHub(r, { silentSuccess: true });
      }, 1500);
    }

    async function putFileWithRetry(filePath, base64Content, commitMessage, knownSha, allowRetry) {
      const encoded = encodeGitHubPath(filePath);
      const url = `https://api.github.com/repos/${encodeURIComponent(config.owner)}/${encodeURIComponent(config.repo)}/contents/${encoded}`;

      let sha = knownSha || null;
      if (!sha) {
        const metaRes = await fetchRemoteFileMeta(filePath, true);
        if (metaRes.ok && metaRes.body && metaRes.body.sha) {
          sha = metaRes.body.sha;
        } else if (metaRes.status !== 404) {
          throw new Error(formatApiError(metaRes.status, metaRes.body));
        }
      }

      const payload = {
        message: commitMessage,
        content: base64Content,
        branch: config.branch
      };
      if (sha) payload.sha = sha;

      const putRes = await githubRequest(url, {
        method: 'PUT',
        headers: Object.assign({ 'Content-Type': 'application/json' }, buildHeaders(true)),
        body: JSON.stringify(payload)
      });

      if (putRes.ok) {
        return {
          sha: putRes.body && putRes.body.content ? putRes.body.content.sha : null,
          commitSha: putRes.body && putRes.body.commit ? putRes.body.commit.sha : null,
          commitUrl: putRes.body && putRes.body.commit ? putRes.body.commit.html_url : null
        };
      }

      if (putRes.status === 409 && allowRetry) {
        const fresh = await fetchRemoteFileMeta(filePath, true);
        const freshSha = fresh.ok && fresh.body ? fresh.body.sha : null;
        return putFileWithRetry(filePath, base64Content, commitMessage, freshSha, false);
      }

      throw new Error(formatApiError(putRes.status, putRes.body));
    }

    async function pushToGitHub(reason, opts) {
      const options = opts || {};
      if (!isConnected()) {
        if (!options.silent && callbacks.onToast) {
          callbacks.onToast('请先在顶部「GitHub 同步」中配置 Fine-grained Token');
        }
        return { ok: false, error: '未配置 Token' };
      }

      if (inFlightPush) {
        queuedPushReason = reason || queuedPushReason || 'update dashboard data';
        return { ok: true, queued: true };
      }

      if (debounceTimer) {
        clearTimeout(debounceTimer);
        debounceTimer = null;
      }

      inFlightPush = true;
      setSyncState({
        status: 'syncing',
        message: '正在同步到 GitHub...',
        lastError: null
      });

      try {
        const snapshot = store.getSyncPayload();
        const jsonStr = JSON.stringify(snapshot, null, 2) + '\n';
        const b64 = utf8ToBase64(jsonStr);
        const msg = `chore(dashboard): ${reason || 'update archive data via web UI'}`;

        const result = await putFileWithRetry(config.dataPath, b64, msg, syncState.remoteSha, true);
        store.markSynced(result.sha, snapshot.updatedAt);

        setSyncState({
          status: 'synced',
          message: '已同步到 GitHub',
          remoteSha: result.sha || syncState.remoteSha,
          lastSyncedAt: new Date().toISOString(),
          lastCommitUrl: result.commitUrl || syncState.lastCommitUrl,
          lastError: null
        });

        if (!options.silentSuccess && callbacks.onToast) {
          callbacks.onToast('已成功同步并提交到 GitHub 仓库');
        }
        return { ok: true, sha: result.sha, commitUrl: result.commitUrl };
      } catch (err) {
        const errMsg = err && err.message ? err.message : '未知同步错误';
        setSyncState({
          status: 'error',
          message: '同步失败，点击查看',
          lastError: errMsg
        });
        if (callbacks.onToast) {
          callbacks.onToast(`GitHub 同步失败：${errMsg}`);
        }
        return { ok: false, error: errMsg };
      } finally {
        inFlightPush = false;
        if (queuedPushReason) {
          const nextReason = queuedPushReason;
          queuedPushReason = null;
          schedulePush(nextReason);
        }
      }
    }

    async function uploadImageAsset(file, keySlug, dataUrlPreview) {
      if (!isConnected()) {
        throw new Error('未连接 GitHub 同步');
      }
      if (file.size > 2 * 1024 * 1024) {
        throw new Error('图片文件超过 2MB 限制，请压缩后再上传');
      }

      const extMatch = String(file.name || '').toLowerCase().match(/\.([a-z0-9]+)$/);
      let ext = extMatch ? extMatch[1] : 'png';
      if (!['svg', 'png', 'jpg', 'jpeg', 'webp', 'gif'].includes(ext)) {
        ext = (file.type || '').includes('svg') ? 'svg' : 'png';
      }
      const safeKey = String(keySlug || 'icon').toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '') || 'icon';
      const fileName = `${safeKey}.${ext}`;
      const repoFilePath = `${config.assetsDir}/${fileName}`;

      setSyncState({
        status: 'syncing',
        message: `正在上传图标 ${fileName}...`,
        lastError: null
      });

      const buf = await file.arrayBuffer();
      const b64 = arrayBufferToBase64(buf);
      const res = await putFileWithRetry(
        repoFilePath,
        b64,
        `assets(dashboard): upload custom icon ${fileName}`,
        null,
        true
      );

      const shortSha = (res.sha || String(Date.now())).slice(0, 8);
      // Relative path from index.html (strip shared project subdir prefix if present)
      const rootPrefix = config.dataPath.includes('/data/')
        ? config.dataPath.slice(0, config.dataPath.indexOf('/data/') + 1)
        : '';
      const relPrefix = rootPrefix && config.assetsDir.startsWith(rootPrefix)
        ? config.assetsDir.slice(rootPrefix.length)
        : config.assetsDir;
      const relUrl = `${relPrefix}/${fileName}?v=${shortSha}`;

      if (dataUrlPreview) {
        sessionPreviews[relUrl] = dataUrlPreview;
        try {
          if (dataUrlPreview.length < 300000) {
            global.sessionStorage.setItem(SESSION_PREVIEW_KEY, JSON.stringify(sessionPreviews));
          }
        } catch (e) {}
      }

      setSyncState({
        status: 'synced',
        message: '图标文件已上传到仓库',
        lastSyncedAt: new Date().toISOString(),
        lastCommitUrl: res.commitUrl || syncState.lastCommitUrl,
        lastError: null
      });

      return { relUrl, repoFilePath, commitUrl: res.commitUrl };
    }

    function resolveDisplayUrl(url) {
      if (!url) return url;
      return sessionPreviews[url] || url;
    }

    // Subscribe to store data mutations for automatic debounced commit
    if (store && typeof store.subscribeMutation === 'function') {
      store.subscribeMutation((reason) => {
        if (isConnected() && config.autoSync) {
          schedulePush(reason);
        } else if (isConnected()) {
          setSyncState({
            status: 'pending',
            message: '有未推送的修改（手动模式）'
          });
        }
      });
    }

    return {
      getConfig,
      saveConfig,
      clearToken,
      isConnected,
      getStatus,
      subscribe,
      testConnection,
      pullFromGitHub,
      pushToGitHub,
      schedulePush,
      uploadImageAsset,
      resolveDisplayUrl
    };
  }

  global.createGitHubSync = createGitHubSync;
})(window);
