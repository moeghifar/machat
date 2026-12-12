// The top-bar censor menu's rules, on plain objects (src/CensorMenu.jsx exports them; Solid's JSX is not loaded here).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { defaults, PARTS } from '../electron/settings.js';

// The helpers sit above the component; evaluate just them (the file's JSX needs Vite).
const src = fs.readFileSync(new URL('../src/CensorMenu.jsx', import.meta.url), 'utf8');
const body = src.slice(src.indexOf('export const GROUPS'), src.indexOf('export default')).replace(/export const /g, 'const ');
const M = new Function(body + '; return { GROUPS, partOn, groupFull, allFull, setPart, setGroup, setAll };')();

test('the menu shows the same parts as the settings schema', () => {
  assert.deepEqual(Object.fromEntries(M.GROUPS.map((g) => [g.col, g.parts.map(([p]) => p)])), PARTS);
});

test('one part, one bundle, everything', () => {
  const b = defaults().blur;
  b.list = b.chat = false;
  M.setPart(b, 'chat', 'photo', true); // a part on turns its column on
  assert.equal(b.chat, true);
  assert.equal(M.partOn(b, 'list', 'name'), false, 'column off hides nothing');
  M.setPart(b, 'chat', 'photo', false);
  assert.equal(M.partOn(b, 'chat', 'photo'), false);
  assert.equal(M.groupFull(b, M.GROUPS[1]), false);
  M.setGroup(b, M.GROUPS[1], true); // the bundle: column on and all its parts
  assert.equal(M.groupFull(b, M.GROUPS[1]), true);
  assert.equal(M.allFull(b), false);
  M.setAll(b, true);
  assert.equal(M.allFull(b), true);
  M.setAll(b, false);
  assert.deepEqual([b.list, b.chat], [false, false]);
  assert.equal(b.chat_photo, true, 'parts are kept for next time');
});
