const fs = require('fs');
const path = require('path');

const sourcePath = path.join(__dirname, 'speaker-notes.txt');
const targetPath = path.join(__dirname, 'speaker-notes.js');

const parseNotes = text => text
  .split(/^===\s*/m)
  .filter(block => block.trim())
  .map(block => {
    const [header, ...lines] = block.split('\n');
    const id = header.split('|')[0].trim();
    return [id, lines.join('\n').trim()];
  })
  .filter(([, notes]) => notes);

const notes = Object.fromEntries(parseNotes(fs.readFileSync(sourcePath, 'utf8')));
fs.writeFileSync(targetPath, `const speakerNotes = ${JSON.stringify(notes, null, 2)};\n`);
console.log(`speaker-notes.js: ${Object.keys(notes).length} slides with notes`);
