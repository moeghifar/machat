// Debug-only harness (MACHAT_SCENARIO=modes; never packaged). Throw-away profile only: the mock server
// (MACHAT_WEB_URL), or MACHAT_SCENARIO_LIVE=copy with a COPIED account partition (live WhatsApp, read-only).
// Switches the censor style through set_settings (the call Settings' style dropdown makes) and checks the page:
// computed filter/mask per mode, and on live pages which visible text/pictures stay uncovered (tags/classes only, never text).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { app } from 'electron';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// MACHAT_SCENARIO_SVC=telegram probes the Telegram mock (:8788) instead of WhatsApp.
const SVC = process.env.MACHAT_SCENARIO_SVC || 'whatsapp';
const PICK = { whatsapp: { name: '#pane-side span[title]', msg: '#main span.selectable-text', pic: '#pane-side img' },
  telegram: { name: '#column-left .chatlist-chat .peer-title', msg: '#column-center .bubble .message', pic: '#column-left .chatlist-chat .avatar, #column-left .chatlist-chat avatar-element' } }[SVC];
const ROOTS = { whatsapp: ['#pane-side', '#main', '#pane-side [role="gridcell"]'], telegram: ['#column-left', '#column-center', '#column-left .chatlist-chat'] }[SVC]; // list, chat, first chat row
const PROBE = `(() => { const cs = (s) => { const e = document.querySelector(s); if (!e) return null; const c = getComputedStyle(e);
  return { filter: c.filter, mask: c.webkitMaskImage !== 'none', fill: c.webkitTextFillColor, bg: c.backgroundColor, sec: c.webkitTextSecurity }; };
  return { mode: (__machatLib.state || {}).mode, name: cs(${JSON.stringify(PICK.name)}), msg: cs(${JSON.stringify(PICK.msg)}), pic: cs(${JSON.stringify(PICK.pic)}) }; })()`;
// Every visible text node / picture in the list and the open chat (composer excluded): covered when it or an ancestor
// has a filter, a mask, text-security or transparent fill. Uncovered ones are reported as a tag.class path.
const COVER = `(() => {
  const covered = (e) => { for (; e && e !== document.body; e = e.parentElement) { const c = getComputedStyle(e);
    if (c.filter !== 'none' || c.webkitMaskImage !== 'none' || c.webkitTextSecurity !== 'none' || c.webkitTextFillColor === 'rgba(0, 0, 0, 0)') return true; } return false; };
  const desc = (e) => { const p = []; for (let i = 0; e && i < 4; e = e.parentElement, i++) p.unshift(e.tagName.toLowerCase() + (e.getAttribute('dir') ? '[dir]' : '') + (e.getAttribute('role') ? '[role=' + e.getAttribute('role') + ']' : '') + (e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : '')); return p.join('>'); };
  const out = {};
  for (const root of [document.querySelector(${JSON.stringify(ROOTS[0])}), document.querySelector(${JSON.stringify(ROOTS[1])})]) {
    if (!root) continue;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const els = new Set();
    for (let n; (n = w.nextNode());) if (n.nodeValue.trim() && !n.parentElement.closest('footer')) els.add(n.parentElement);
    for (const i of root.querySelectorAll('img')) if (i.width > 8) els.add(i);
    for (const e of els) { const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue;
      const k = root.id || root.tagName.toLowerCase(); out[k] ||= { total: 0, open: {} }; out[k].total++;
      if (!covered(e)) { const d = desc(e); out[k].open[d] = (out[k].open[d] || 0) + 1; } }
  }
  return out; })()`;
const EXPECT = {
  blur: (r) => /blur\(5px\)/.test(r.name.filter) && !r.name.mask && /blur\(6px\)/.test(r.pic.filter),
  halftone: (r) => r.name.mask && r.pic.mask,
  solid: (r) => r.name.filter === 'none' && !r.name.mask && r.name.bg !== 'rgba(0, 0, 0, 0)',
  glyph: (r) => r.name.sec === 'square' && !r.name.mask,
  bars: (r) => !r.name.mask && r.name.filter === 'none',
  pixel: (r) => !r.name.mask && /mc-pixel/.test(r.pic.filter),
  scramble: (r) => !r.name.mask && r.name.filter === 'none',
};

export async function runModes(m) {
  const log = (...a) => console.log('SCENARIO', ...a);
  const live = process.env.MACHAT_SCENARIO_LIVE === 'copy';
  if (app.getPath('userData').startsWith(path.join(os.homedir(), '.config')) || (!live && !process.env.MACHAT_WEB_URL)) { log('REFUSED: needs a throw-away XDG_CONFIG_HOME'); return m.quit(); }
  const call = (cmd, args = {}) => m.cmds[cmd](args);
  const set = (patch) => call('set_settings', { s: { ...structuredClone(m.settings()), blur: { ...m.settings().blur, ...patch } } });
  const acct = m.settings().accounts.find((a) => a.service === SVC) ?? await call('add_account', { service: SVC });
  await call('activate_account', { id: acct.id ?? m.settings().accounts.at(-1).id });
  const view = () => m.accts.views.get(m.state.active);
  const js = (s) => view().webContents.executeJavaScript(s);
  if (live) { m.state.overlay = false; m.accts.layout(); m.win().show(); }
  if (live) { // wait for the chat list, then open the first chat by a real click
    for (let i = 0; i < 60 && !(await js(`!!document.querySelector(${JSON.stringify(ROOTS[2])})`).catch(() => false)); i++) await wait(1000);
    const r = await js(`(() => { const e = document.querySelector(${JSON.stringify(ROOTS[2])}); if (!e) return null; const b = e.getBoundingClientRect(); return { x: Math.max(20, b.x + b.width / 2), y: b.y + b.height / 2 }; })()`);
    log("CLICK", JSON.stringify(r));
    if (r) for (const type of ['mouseDown', 'mouseUp']) view().webContents.sendInputEvent({ type, x: Math.round(r.x), y: Math.round(r.y), button: 'left', clickCount: 1 });
    await wait(3000);
    log('OPENED', await js(`document.querySelectorAll('#main [role="row"], #column-center .bubble').length`));
  } else await wait(4000);
  if (live) log('ROW', JSON.stringify(await js(`(() => { const out = []; const walk = (e, d) => { if (d > 6 || out.length > 60) return; out.push('  '.repeat(d) + e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\\s+/).join('.') : '')); for (const c of e.children) walk(c, d + 1); }; const r = document.querySelector(${JSON.stringify(ROOTS[2])}); r && walk(r, 0); const h = document.querySelector('#column-center .chat-info, #column-center .sidebar-header'); h && walk(h, 0); const b = document.querySelector('#column-center .bubble'); b && walk(b, 0); return out; })()`)));
  await set({ hover_reveal: false, enabled: true, list: true, chat: true });
  let fails = 0;
  for (const mode of ['halftone', 'blur', 'halftone', 'solid', 'blur', 'glyph', 'halftone', 'pixel', 'bars', 'scramble', 'blur']) {
    await set({ mode });
    await wait(600);
    const r = await js(PROBE);
    let pass = false; try { pass = r.mode === mode && r.name && EXPECT[mode](r); } catch {}
    if (!pass) fails++;
    log(pass ? 'PASS' : 'FAIL', mode, JSON.stringify(r));
    if (live && (mode === 'blur' || mode === 'halftone')) log('COVER', mode, JSON.stringify(await js(COVER)));
  }
  if (live) { m.state.overlay = false; m.accts.layout(); m.win().show(); await wait(1000); log("VISIBLE", view().getVisible(), JSON.stringify(view().getBounds()));
  } if (live) { // sharpness of the chat list as painted: mean horizontal pixel gradient (text edges). Numbers only.
    const rect = await js(`(() => { const b = document.querySelector(${JSON.stringify(ROOTS[0])}).getBoundingClientRect(); return { x: Math.max(0, Math.round(b.x)), y: Math.round(b.y), width: Math.round(b.width + Math.min(0, b.x)), height: Math.round(Math.min(b.height, 500)) }; })()`);
    const sharp = async () => { const img = (await view().webContents.capturePage()).crop(rect); const { width: w, height: h } = img.getSize(); if (!w) return "empty " + JSON.stringify(rect); const b = img.toBitmap(); let s = 0;
      for (let y = 0; y < h; y++) for (let x = 1; x < w; x++) { const i = (y * w + x) * 4; s += Math.abs(b[i] - b[i - 4]) + Math.abs(b[i + 1] - b[i - 3]); } return Math.round(s / (w * h) * 100) / 100; };
    for (const [label, patch] of [['off', { list: false, chat: false, enabled: false }], ['blur', { list: true, chat: true, enabled: true, mode: 'blur' }], ['halftone', { mode: 'halftone' }], ['solid', { mode: 'solid' }], ['blur again', { mode: 'blur' }]]) {
      await set(patch); await wait(800); log('SHARPNESS', label, await sharp());
    }
  }
  log('DONE fails=' + fails);
  m.quit();
}

// MACHAT_SCENARIO=menu (mock server, throw-away profile): the floating censor menu, driven by real clicks.
export async function runMenu(m) {
  const log = (...a) => console.log('SCENARIO', ...a);
  if (app.getPath('userData').startsWith(path.join(os.homedir(), '.config')) || !process.env.MACHAT_WEB_URL) { log('REFUSED'); return m.quit(); }
  const call = (cmd, args = {}) => m.cmds[cmd](args);
  let fails = 0;
  const ok = (name, pass, ev) => { if (!pass) fails++; log(pass ? 'PASS' : 'FAIL', name, JSON.stringify(ev ?? null)); };
  const acct = await call('add_account', { service: 'whatsapp' });
  await call('activate_account', { id: acct?.id ?? m.settings().accounts.at(-1).id });
  m.win().show(); await wait(4000);
  const shell = m.win().webContents, view = () => m.accts.views.get(m.state.active);
  const click = async (wc, x, y) => { for (const type of ['mouseDown', 'mouseUp']) wc.sendInputEvent({ type, x: Math.round(x), y: Math.round(y), button: 'left', clickCount: 1 }); await wait(700); };
  const at = (wc, sel) => wc.executeJavaScript(`(() => { const b = document.querySelector(${JSON.stringify(sel)})?.getBoundingClientRect(); return b && { x: b.x + b.width / 2, y: b.y + b.height / 2 }; })()`);
  const tile = await at(shell, '[data-service="whatsapp"]'); await click(shell, tile.x, tile.y); await wait(1500);
  log('DIRECT', JSON.stringify(await shell.executeJavaScript(`(async () => { const s = (await window.machat.invoke('get_settings')).v; s.blur.typing = !s.blur.typing; const r = await window.machat.invoke('set_settings', { s }); return { r: r.err ?? r.v?.blur?.typing, want: s.blur.typing }; })()`)), 'main', m.settings().blur.typing);
  log('HIT', JSON.stringify(await shell.executeJavaScript(`(() => { const e = document.elementFromPoint(600, 400); return e && (e.tagName + '.' + e.className); })()`)));
  const before = JSON.stringify(view().getBounds());
  log('BEFORE visible', view().getVisible(), 'overlay', m.state.overlay, 'home', await shell.executeJavaScript(`!!document.querySelector('[data-testid="tb-home"][aria-selected="true"]')`));
  const c = await at(shell, '[data-testid="tb-censor-menu"]');
  ok('caret visible', !!c && c.x > 0, c);
  await click(shell, c.x, c.y);
  const mv = m.win().contentView.children.at(-1);
  ok('menu view on top and visible', mv?.webContents?.getURL().endsWith('#censor-menu') && mv.getVisible(), mv?.getBounds());
  await wait(600); fs.writeFileSync(path.join(m.out, 'menu-view.png'), (await mv.webContents.capturePage()).toPNG()); fs.writeFileSync(path.join(m.out, 'chat-view.png'), (await view().webContents.capturePage()).toPNG());
  ok('chat stays visible, same size', view().getVisible() && JSON.stringify(view().getBounds()) === before, { before, now: view().getBounds() });
  await wait(800);
  fs.writeFileSync(path.join(m.out, 'menu-open.png'), (await m.win().webContents.capturePage()).toPNG()); // shell only
  const chip = await at(mv.webContents, '[data-testid="censor-list-name"]');
  ok('chip found in floating menu', !!chip, chip);
  const was = m.settings().blur.list_name;
  await click(mv.webContents, chip.x, chip.y);
  ok('chip toggles setting', m.settings().blur.list_name === !was, { was, now: m.settings().blur.list_name });
  const f = await view().webContents.executeJavaScript(`getComputedStyle(document.querySelector('#pane-side span[title]')).filter`);
  ok('live chat follows at once', (f !== 'none') === m.settings().blur.list_name, f);
  await click(mv.webContents, chip.x, chip.y); // back
  view().webContents.focus(); await wait(500);
  ok('focus to chat closes menu', !mv.getVisible());
  const shellOpen = await shell.executeJavaScript(`document.querySelector('[data-testid="tb-censor-menu"]').getAttribute('aria-expanded')`);
  ok('caret shows closed', shellOpen === 'false', shellOpen);
  await click(shell, c.x, c.y);
  ok('reopens from caret', mv.getVisible());
  mv.webContents.sendInputEvent({ type: 'keyDown', keyCode: 'Escape' }); await wait(600);
  ok('Escape closes', !mv.getVisible());
  await shell.executeJavaScript(`(async () => { const s = (await window.machat.invoke('get_settings')).v; s.blur.chat_name = !s.blur.chat_name; await window.machat.invoke('set_settings', { s }); })()`);
  await wait(800);
  ok('settings change keeps menu closed', !mv.getVisible());
  log('DONE fails=' + fails);
  m.quit();
}

// Update notice and button: stubs the in-app updater (check finds 9.9.9, install reports progress), then drives the
// ribbon (Update now, Later) and the top-bar pill the way a user would. Writes upd-*.png.
export async function runUpdate(m) {
  const log = (...a) => console.log('SCENARIO', ...a);
  if (app.getPath('userData').startsWith(path.join(os.homedir(), '.config')) || !process.env.MACHAT_WEB_URL) { log('REFUSED'); return m.quit(); }
  let fails = 0, installs = 0;
  const ok = (name, pass, ev) => { if (!pass) fails++; log(pass ? 'PASS' : 'FAIL', name, JSON.stringify(ev ?? null)); };
  const shell = m.win().webContents, emit = (v) => shell.send('mc:update', v);
  m.cmds.check_update = async () => ({ current: app.getVersion(), latest: '9.9.9', newer: true, auto: true });
  m.cmds.install_update = async () => { installs++; emit({ phase: 'downloading', percent: 0 }); setTimeout(() => emit({ phase: 'downloading', percent: 42 }), 800); };
  const acct = await m.cmds.add_account({ service: 'whatsapp' });
  await m.cmds.activate_account({ id: acct?.id ?? m.settings().accounts.at(-1).id });
  m.win().show();
  const q = (sel) => shell.executeJavaScript(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width, h: b.height, bottom: b.bottom, text: e.innerText.trim(), hit: document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2) === e || e.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)) }; })()`);
  const click = async (sel) => { const r = await q(sel); if (r) for (const type of ['mouseDown', 'mouseUp']) shell.sendInputEvent({ type, x: Math.round(r.x), y: Math.round(r.y), button: 'left', clickCount: 1 }); await wait(1200); return r; };
  const shot = async (n) => fs.writeFileSync(path.join(m.out, `upd-${n}.png`), (await m.win().capturePage()).toPNG());
  const view = () => m.accts.views.get(m.state.active);
  for (let i = 0; i < 20 && !(await q('[data-testid="update-ribbon"]')); i++) await wait(1000);
  await wait(1000); // let the slide-in animation finish
  const rib = await q('[data-testid="update-ribbon"]');
  ok('ribbon shows', !!rib, rib); await shot('1-ribbon');
  ok('chat moved below ribbon', !!rib && view().getBounds().y >= Math.floor(rib.bottom), { view: view().getBounds(), ribbonBottom: rib?.bottom });
  const get = await q('[data-testid="update-get"]');
  ok('Update now clickable (not under the chat)', get?.hit && view().getBounds().y >= Math.floor(get.bottom), get);
  await click('[data-testid="update-later"]'); await shot('2-later');
  const pill = await q('[data-testid="tb-update"]');
  ok('Later hides ribbon, pill stays', !(await q('[data-testid="update-ribbon"]')) && !!pill, pill);
  ok('chat back up', view().getBounds().y <= 48, view().getBounds());
  await click('[data-testid="tb-update"]'); await wait(1000); await shot('3-pill-click');
  const after = await q('[data-testid="update-ribbon"]');
  ok('pill click starts install', installs === 1, { installs });
  ok('pill click shows progress', !!after && /42%/.test(after.text), after);
  await click('[data-testid="tb-update"]');
  ok('no second download while one runs', installs === 1, { installs });
  emit({ phase: 'error', error: 'net down' }); await wait(800); await shot('4-error');
  const err = await q('[data-testid="update-ribbon"]');
  ok('error shows with Try again', !!err && /Try again/.test(err.text), err);
  log('DONE fails=' + fails);
  m.quit();
}
