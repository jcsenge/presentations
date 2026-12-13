const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

test('builds rehearsal notes for all 30 slides and retains the closing notes', () => {
  const writes = [];
  const build = fs.readFileSync(path.join(__dirname, 'build-notes.js'), 'utf8');
  vm.runInNewContext(build, {
    __dirname,
    console: { log() {} },
    require: name => name === 'fs'
      ? { ...fs, writeFileSync: (target, content) => writes.push({ target, content }) }
      : require(name)
  });

  assert.equal(writes.length, 1);
  assert.equal(writes[0].target, path.join(__dirname, 'speaker-notes.js'));
  const notes = vm.runInNewContext(`${writes[0].content}\nspeakerNotes;`);
  assert.equal(Object.keys(notes).length, 31);
  assert.match(notes.hello, /Ma arról szeretnék beszélni veletek/);
  assert.match(notes.hobbies, /Szeretek utazni, edzeni, festeni/);
  assert.match(notes['friends-encryption'], /Lélekben én ott vagyok/);
  assert.match(notes['friends-encryption'], /https:\/\/takeitdown\.ncmec\.org\/faq\//);
  assert.match(notes['questions-end'], /kérdés-kalapból/);

  const slideSources = fs.readdirSync(path.join(__dirname, 'slides'))
    .map(file => fs.readFileSync(path.join(__dirname, 'slides', file), 'utf8'))
    .join('\n');
  for (const [id, content] of Object.entries(notes)) {
    assert.ok(slideSources.includes(`id="${id}"`), `Unknown slide: ${id}`);
    assert.doesNotMatch(content, /Forrás:|Diaazonosító:/);
  }
});
