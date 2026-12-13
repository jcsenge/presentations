slideTemplates.push(`
<section class="slide cyber-slide" id="game-blanks" data-chapter="Közös játék">
  <div class="sprites" aria-hidden="true">
    <span class="sprite sprite-bob" style="--x: 5%; --y: 14%; --s: 1; --d: 0s; --c: #ff3b1f">🍅</span>
    <span class="sprite sprite-drift" style="--x: 22%; --y: 10%; --s: .8; --d: -2s; --c: #c026ff">👾</span>
    <span class="sprite sprite-pulse" style="--x: 40%; --y: 16%; --s: .9; --d: -1s; --c: #00f0ff">🐱</span>
    <span class="sprite sprite-drift" style="--x: 32%; --y: 30%; --s: .7; --d: -4s; --c: #ff3b1f">🍅</span>
    <span class="sprite sprite-pulse" style="--x: 50%; --y: 8%; --s: .8; --d: -2.5s; --c: #ff2bd6">💥</span>
    <span class="sprite sprite-bob" style="--x: 14%; --y: 26%; --s: .7; --d: -1.5s; --c: #00f0ff">⭐</span>
  </div>
  <div class="slide-content">
    <img class="cyber-dog" src="photos/dog11.png" alt="Ásítozó barna kutya kilógó nyelvvel">
    <button type="button" class="sprite sprite-bob secret-copy" data-copy-prompt tabindex="-1" aria-label="Prompt másolása" style="--x: 88%; --y: 80%; --s: .9; --d: -3s; --c: #c026ff">🧱</button>
    <h2>Ti döntötök!</h2>
    <div class="tiles">
      <div class="tile" style="--neon: #ff3b1f"><h3>Ellenségek <span aria-hidden="true">👾</span></h3><input class="blank" type="text" name="enemies" aria-label="Ellenségek" placeholder="Írd ide…" autocomplete="off"></div>
      <div class="tile" style="--neon: #c026ff"><h3>Akadályok <span aria-hidden="true">🧱</span></h3><input class="blank" type="text" name="obstacles" aria-label="Akadályok" placeholder="Írd ide…" autocomplete="off"></div>
      <div class="tile" style="--neon: #00f0ff"><h3>Főszereplő <span aria-hidden="true">🎮</span></h3><input class="blank" type="text" name="character" aria-label="Főszereplő" placeholder="Írd ide…" autocomplete="off"></div>
    </div>
  </div>
</section>
`);
