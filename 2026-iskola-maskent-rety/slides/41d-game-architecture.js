slideTemplates.push(`
<section class="slide cyber-slide" id="game-architecture" data-chapter="Közös játék">
  <div class="sprites" aria-hidden="true">
    <span class="sprite sprite-bob" style="--x: 3%; --y: 80%; --s: .8; --d: 0s; --c: #00f0ff">🍅</span>
    <span class="sprite sprite-drift" style="--x: 90%; --y: 8%; --s: .8; --d: -2s; --c: #c026ff">🧱</span>
  </div>
  <div class="slide-content">
    <h2>Mi van a <mark>játék</mark> belsejében?</h2>
    <div class="arch">
      <div class="arch-node" style="--neon: #ff2bd6"><span class="flow-icon" aria-hidden="true">🤖</span><h3>A gép</h3><p>Megírja a fájlokat</p></div>
      <div class="arch-computer" style="--neon: #00f0ff">
        <h3><span aria-hidden="true">💻</span> A számítógép &nbsp;<span aria-hidden="true">📁</span> játék mappa</h3>
        <ul class="arch-files">
          <li style="--neon: #7dff6b"><span aria-hidden="true">📄</span><b>index.html</b><span>egy fájl, ami összefogja a többit</span></li>
          <li style="--neon: #ffd23f"><span aria-hidden="true">🧰</span><b>three.js</b><span>kész 3D eszköztár</span></li>
          <li style="--neon: #c026ff"><span aria-hidden="true">⚙️</span><b>logic.js</b><span>egy fájl, ami leírja a fizikát és a szabályokat</span></li>
          <li style="--neon: #00f0ff"><span aria-hidden="true">🎥</span><b>main.js</b><span>egy fájl, ami kirajzol és figyeli a gombokat</span></li>
          <li class="arch-hot" style="--neon: #ff2bd6"><span aria-hidden="true">🎨</span><b>theme.js</b><span>egy fájl, ami leírja a kinézetet</span>
            <ul class="arch-parts" aria-label="Ezt ti találjátok ki">
              <li>🍅 ellenségek</li><li>🧱 akadályok</li><li>🐱 főszereplő</li><li>✨ lövedék</li>
            </ul>
          </li>
        </ul>
      </div>
      <div class="arch-node" style="--neon: #7dff6b"><span class="flow-icon" aria-hidden="true">🌐</span><h3>Böngésző</h3><p>Megnyitja ➜ <b>🎮 játék!</b></p></div>
    </div>
  </div>
</section>
`);
