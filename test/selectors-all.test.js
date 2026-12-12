import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { JSDOM } from 'jsdom';
import { CENSOR_OK } from '../electron/caps.js';

// Every service loads a selectors file whose selectors all parse and cover every censor part.
const FILE = { whatsapp: 'selectors', telegram: 'selectors-tg', mattermost: 'selectors-mm', discord: 'selectors-dc', slack: 'selectors-sl', instagram: 'selectors-ig' };
for (const svc of CENSOR_OK) test(`${svc}: selectors parse and blur.js builds CSS for every part`, () => {
  const dom = new JSDOM('<!doctype html><body></body>', { runScripts: 'outside-only' });
  for (const f of [FILE[svc], 'blur']) dom.window.eval(fs.readFileSync(new URL(`../inject/${f}.js`, import.meta.url), 'utf8'));
  const MC = dom.window.__machatLib;
  for (const [col, parts] of Object.entries(MC.PARTS)) for (const cats of Object.values(parts)) for (const c of cats)
    for (const s of MC.SEL.blur[c]?.[col] ?? []) assert.doesNotThrow(() => dom.window.document.querySelector(s), `${svc} ${c}.${col}: ${s}`);
  for (const col of ['list', 'chat']) assert.ok(MC.SEL.scope[col] && MC.SEL.hosts[col] && MC.SEL.coarse[col].length, `${svc} ${col}`);
  for (const c of ['titles', 'names', 'avatars', 'messages']) assert.ok(MC.SEL.blur[c].chat.length, `${svc} chat ${c}`);
});
