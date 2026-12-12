import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// A JSX prop given twice: the last silently wins. <Settings update={update} ... update={upd}> made every Settings change a no-op.
test('no component tag in src/ repeats a prop', () => {
  for (const f of fs.readdirSync(new URL('../src/', import.meta.url)).filter((f) => f.endsWith('.jsx'))) {
    const src = fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8');
    for (const [, tag, body] of src.matchAll(/<([A-Z]\w*)\b((?:[^<>{}]|\{(?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*\})*)\/?>/g)) {
      const flat = body.replace(/\{(?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*\}/g, '{}');
      const names = [...flat.matchAll(/(?:^|\s)([A-Za-z][\w:-]*)=/g)].map((m) => m[1]);
      const dup = names.filter((n, i) => names.indexOf(n) !== i);
      assert.deepEqual(dup, [], `${f}: <${tag}> repeats ${dup.join(', ')}`);
    }
  }
});
