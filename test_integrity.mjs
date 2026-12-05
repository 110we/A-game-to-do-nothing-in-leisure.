import fs from 'node:fs';
import assert from 'node:assert/strict';
import { ACADEMY_LESSONS, QUIZZES, GLOSSARY, MAN_PAGES } from './academy.js';

const html = fs.readFileSync('./index.html', 'utf8');
const gameJs = fs.readFileSync('./game.js', 'utf8');

// 1. Verify Academy completeness
assert.equal(ACADEMY_LESSONS.length, 10, 'Expected 10 academy lessons');
assert.equal(QUIZZES.length, 10, 'Expected 10 quizzes');
for (const q of QUIZZES) {
  assert.ok(q.answer >= 0 && q.answer < q.options.length, `Invalid quiz answer index in ${q.id}`);
}
assert.ok(Object.keys(GLOSSARY).length >= 16, 'Expected at least 16 glossary terms');
assert.ok(Object.keys(MAN_PAGES).length >= 20, 'Expected at least 20 man pages');

// 2. Verify every getElementById in game.js exists in index.html
const idMatches = [...gameJs.matchAll(/getElementById\(['"]([a-zA-Z0-9_-]+)['"]\)/g)];
const missingIds = [];
for (const m of idMatches) {
  const id = m[1];
  if (!html.includes(`id="${id}"`)) missingIds.push(id);
}
assert.deepEqual(missingIds, [], `Missing DOM IDs in index.html: ${missingIds.join(', ')}`);

console.log(`PASS: ${ACADEMY_LESSONS.length} lessons, ${QUIZZES.length} quizzes, ${Object.keys(GLOSSARY).length} glossary terms, ${idMatches.length} DOM IDs verified.`);


// 3. Free-roam design invariants: discovery and actions are not gated by mission order.
assert.match(gameJs, /自由探索：扫描可发现整个虚构靶场/);
assert.match(gameJs, /允许跳过 audit 直接尝试验证/);
assert.match(gameJs, /允许直接加固/);
assert.match(gameJs, /靶场中不存在主机/);
console.log('PASS: free-roam progression checks.');
