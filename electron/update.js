// Update check: asks GitHub for the latest release and compares versions. This part never downloads or installs;
// the button only opens the release page in the browser.
export const REPO = 'moeghifar/machat';
export const RELEASES = `https://github.com/${REPO}/releases`;

/** 1 when a > b, -1 when a < b, 0 when equal. "v1.2.3" and "1.2.3" both work; pre-release tags count as older. */
export function cmpVersion(a, b) {
  const p = (v) => String(v).replace(/^v/, '').split('-');
  const [x, xp] = p(a), [y, yp] = p(b);
  const xs = x.split('.').map(Number), ys = y.split('.').map(Number);
  for (let i = 0; i < 3; i++) if ((xs[i] || 0) !== (ys[i] || 0)) return (xs[i] || 0) > (ys[i] || 0) ? 1 : -1;
  return xp === yp ? 0 : xp === undefined ? 1 : yp === undefined ? -1 : 0;
}

/** { current, latest, newer, url }. Throws on network or API errors. */
export async function checkUpdate(current, get = fetch) {
  const r = await get(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(10000) });
  if (!r.ok) throw new Error(`GitHub answered ${r.status}`);
  const j = await r.json();
  const latest = String(j.tag_name ?? '').replace(/^v/, '');
  if (!/^\d+\.\d+\.\d+/.test(latest)) throw new Error('no release found');
  // Only ever open this repo's own release page, whatever the API returned.
  return { current, latest, newer: cmpVersion(latest, current) > 0, url: `${RELEASES}/tag/v${latest}` };
}

// In-app update (electron-updater, from this repo's GitHub releases). Not on macOS: Squirrel.Mac only installs
// signed builds and the release workflow does not sign. Not on the Windows portable .exe or unpackaged runs either.
// There the notice falls back to the release page above.
export const canAutoUpdate = (packaged, platform = process.platform, env = process.env) =>
  packaged && platform !== 'darwin' && !env.PORTABLE_EXECUTABLE_DIR;

/** Wires autoUpdater to the shell. send(name, v) reaches the shell; quit(finish) runs main's shutdown, then finish(). */
export async function makeUpdater({ app, send, quit }) {
  if (!canAutoUpdate(app.isPackaged)) return null;
  const { default: eu } = await import('electron-updater');
  const u = eu.autoUpdater;
  u.autoDownload = false; // the user decides; Update now downloads and installs
  u.autoInstallOnAppQuit = false;
  const emit = (v) => send('update', v);
  u.on('download-progress', (p) => emit({ phase: 'downloading', percent: Math.round(p.percent) }));
  u.on('update-downloaded', () => { emit({ phase: 'installing' }); quit(() => u.quitAndInstall(true, true)); });
  u.on('error', (e) => emit({ phase: 'error', error: String(e?.message ?? e) }));
  return {
    async check() {
      const r = await u.checkForUpdates();
      const latest = String(r?.updateInfo?.version ?? '');
      const current = app.getVersion();
      return { current, latest, newer: !!latest && cmpVersion(latest, current) > 0, url: `${RELEASES}/tag/v${latest}`, auto: true };
    },
    install: () => { emit({ phase: 'downloading', percent: 0 }); u.downloadUpdate().catch(() => {}); }, // errors arrive as 'error'
  };
}
