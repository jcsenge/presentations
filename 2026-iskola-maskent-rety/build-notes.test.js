const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

test('builds rehearsal notes with removed friends slides merged into the red flags notes', () => {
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
  assert.equal(Object.keys(notes).length, 32);
  assert.match(notes.hello, /Ma arról szeretnék beszélni veletek/);
  assert.match(notes.hobbies, /Szeretek utazni, edzeni, festeni/);
  assert.match(notes['friends-red-flags'], /Titkolózás, nyomás/);
  assert.match(notes['friends-red-flags'], /3 év barátság/);
  assert.match(notes['friends-red-flags'], /Fiúkkal is előfordul/);
  assert.match(notes['friends-red-flags'], /Lélekben én ott vagyok/);
  assert.match(notes['friends-red-flags'], /https:\/\/takeitdown\.ncmec\.org\/faq\//);
  for (const removedId of ['friends-years', 'friends-boys', 'friends-encryption']) {
    assert.equal(notes[removedId], undefined);
  }
  assert.match(notes['questions-end'], /kérdés-kalapból/);
  assert.match(notes['game-intro'], /AI-asszisztens/);
  assert.match(notes['game-blanks'], /ellenségek/);
  assert.match(notes['game-how'], /A gép programoz/);
  assert.match(notes['game-architecture'], /theme\.js/);

  const indexHtml = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  const slideSources = [...indexHtml.matchAll(/<script src="(slides\/[^"]+)"/g)]
    .map(([, file]) => fs.readFileSync(path.join(__dirname, file), 'utf8'))
    .join('\n');
  for (const [id, content] of Object.entries(notes)) {
    assert.ok(slideSources.includes(`id="${id}"`), `Unknown slide: ${id}`);
    assert.doesNotMatch(content, /Forrás:|Diaazonosító:/);
  }
});
