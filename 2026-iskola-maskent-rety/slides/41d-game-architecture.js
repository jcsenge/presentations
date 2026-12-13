slideTemplates.push(`
<section class="slide cyber-slide" id="game-architecture" data-chapter="Közös játék">
  <div class="sprites" aria-hidden="true">
    <span class="sprite sprite-bob" style="--x: 3%; --y: 80%; --s: .8; --d: 0s; --c: #00f0ff">🍅</span>
    <span class="sprite sprite-drift" style="--x: 90%; --y: 8%; --s: .8; --d: -2s; --c: #c026ff">🧱</span>
  </div>
  <div class="slide-content">
    <h2>Mi van a <mark>játék</mark> belsejében?</h2>
    <div class="arch">
      <div class="arch-node" style="--neon: #ff2bd6"><span class="flow-icon" aria-hidden="true">🤖</span><h3>A gép</h3><p>Összeállítja a részeket</p></div>
      <div class="arch-computer" style="--neon: #00f0ff">
        <h3><span aria-hidden="true">📦</span> A játék „dobozai”</h3>
        <ul class="arch-files">
          <li style="--neon: #7dff6b"><span aria-hidden="true">🧩</span><b>Összekötés</b><span>együtt tartja a részeket</span></li>
          <li style="--neon: #ffd23f"><span aria-hidden="true">🧰</span><b>Eszköztár</b><span>segít 3D-ben rajzolni</span></li>
          <li style="--neon: #c026ff"><span aria-hidden="true">⚙️</span><b>Szabályok</b><span>mi történjen a játékban?</span></li>
          <li style="--neon: #00f0ff"><span aria-hidden="true">🎮</span><b>Működés</b><span>mozgás, gombok és kép</span></li>
          <li class="arch-hot" style="--neon: #ff2bd6"><span aria-hidden="true">🎨</span><b>Kinézet</b><span>ezt ti találjátok ki!</span>
            <ul class="arch-parts" aria-label="Ezt ti találjátok ki">
              <li>🍅 ellenségek</li><li>🧱 akadályok</li><li>🐱 főszereplő</li>
            </ul>
          </li>
        </ul>
      </div>
      <div class="arch-node" style="--neon: #7dff6b"><span class="flow-icon" aria-hidden="true">🌐</span><h3>Böngésző</h3><p>Megnyitja ➜ <b>🎮 játék!</b></p></div>
    </div>
  </div>
</section>
`);
