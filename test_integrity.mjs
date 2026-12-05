import fs from 'node:fs';
import assert from 'node:assert/strict';
import { ACADEMY_LESSONS, QUIZZES, GLOSSARY, MAN_PAGES } from './academy.js';
import { PRACTICE_LABS, getPracticeLab } from './practice-labs.js';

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


// 3. Verify the two independent game modes and their rules.
assert.match(html, /data-mode-choice="teaching"/);
assert.match(html, /data-mode-choice="free"/);
assert.match(html, /剧情教学模式/);
assert.match(html, /自由实践模式/);
assert.match(gameJs, /mode: null/);
assert.match(gameJs, /state\.mode === 'free'/);
assert.match(gameJs, /state\.mode === 'teaching'/);
assert.match(gameJs, /TEACHING_STORY/);
assert.match(gameJs, /showTeachingStory\('localhost'\)/);
assert.match(gameJs, /自由实践/);
assert.match(gameJs, /教学模式：请先运行 audit/);
assert.match(gameJs, /教学模式：请先完成 audit 风险审计和 exploit 验证/);
console.log('PASS: teaching and free-play mode checks.');

assert.equal(PRACTICE_LABS.length, 5);
assert.equal(new Set(PRACTICE_LABS.map((lab) => lab.id)).size, 5);
for (const lab of PRACTICE_LABS) { assert.ok(lab.evidence.length >= 3); assert.ok(lab.answer >= 0 && lab.answer < lab.options.length); assert.ok(lab.explanation && lab.remediation && lab.flag); assert.equal(getPracticeLab(lab.id), lab); }
assert.match(gameJs, /case 'practice'/);
assert.match(gameJs, /completedPracticeLabs/);
console.log('PASS: 5 offline practice labs and command integration.');

// 4. Teaching graduation gate and fragile local-server simulation.
assert.match(gameJs, /teachingGraduated/);
assert.match(gameJs, /checkTeachingGraduation/);
assert.match(gameJs, /state\.solvedQuizzes\.length === QUIZZES\.length/);
assert.match(gameJs, /state\.completedPracticeLabs\.length === PRACTICE_LABS\.length/);
assert.match(gameJs, /data-mode-choice="free"/);
assert.match(gameJs, /applyServerStress/);
assert.match(gameJs, /case 'flood'/);
assert.match(gameJs, /case 'reboot'/);
assert.match(gameJs, /服务器崩溃/);
assert.match(gameJs, /completedTeachingChapters/);
assert.match(gameJs, /TEACHING_STORY_IDS\.every/);
assert.match(gameJs, /TEACHING_CHAPTER_HOSTS\.every/);
assert.match(gameJs, /allQuizzesPassed/);
assert.match(gameJs, /allLabsCompleted/);
assert.match(gameJs, /offlineSafeCommands/);
assert.match(gameJs, /当前节点 .*已宕机/);
assert.match(gameJs, /教学章节完成/);
console.log('PASS: explicit chapter graduation, all course/lab requirements, and offline host command lockout.');
