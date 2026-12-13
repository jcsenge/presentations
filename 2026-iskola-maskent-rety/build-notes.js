const fs = require('fs');
const path = require('path');

const sourcePath = path.join(__dirname, 'speaker-notes.txt');
const rehearsalPath = path.join(__dirname, '..', 'prezentacio-proba-jegyzetek.md');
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

const parseRehearsalNotes = text => text
  .split(/^## \d+\. dia[^\n]*\r?\n/m)
  .slice(1)
  .map(block => {
    const metadata = block.match(/^Forrás:[^\n]*Diaazonosító: `([^`]+)`[^\n]*\r?\n/m);
    if (!metadata) throw new Error('Missing slide ID in rehearsal notes');
    return [metadata[1], block.slice(metadata.index + metadata[0].length).trim()];
  });

const indexHtml = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const slideSources = [...indexHtml.matchAll(/<script src="(slides\/[^"]+)"/g)]
  .map(([, file]) => fs.readFileSync(path.join(__dirname, file), 'utf8'))
  .join('\n');

const notes = Object.fromEntries([
  ...parseNotes(fs.readFileSync(sourcePath, 'utf8')),
  ...parseRehearsalNotes(fs.readFileSync(rehearsalPath, 'utf8'))
].filter(([id]) => slideSources.includes(`id="${id}"`)));
fs.writeFileSync(targetPath, `const speakerNotes = ${JSON.stringify(notes, null, 2)};\n`);
console.log(`speaker-notes.js: ${Object.keys(notes).length} slides with notes`);
