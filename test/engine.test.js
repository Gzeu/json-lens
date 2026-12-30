import test from 'node:test';
import assert from 'node:assert/strict';
import { analyze, formatText, formatJson } from '../src/core.js';

const EXAMPLE = "{\"name\":\"demo\",\"ports\":[80,443],\"db\":{\"host\":\"localhost\",\"host\":\"127.0.0.1\"},\"debug\":true}\n";
test('analyzes the bundled example', () => {
  const r = analyze(EXAMPLE);
  assert.ok(r && typeof r.summary === 'string');
  assert.ok(Array.isArray(r.items));
  const check = function(r, assert) {
      assert.ok(r.metrics.nodes > 0);
      assert.ok(r.items.some(x => x.id === "DUPLICATE_KEY"));
      assert.equal(r.metrics.maxDepth, 3);
    };
  check(r, assert);
});
test('formats text and JSON reports', () => {
  const r = analyze(EXAMPLE);
  assert.match(formatText(r), /JSON Lens/);
  assert.equal(JSON.parse(formatJson(r)).items.length, r.items.length);
});
test('handles empty input without throwing', () => {
  const r = analyze('');
  assert.ok(Array.isArray(r.items));
});
