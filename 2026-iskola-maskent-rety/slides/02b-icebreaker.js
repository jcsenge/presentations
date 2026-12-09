const icebreakerQuestions = [
  { icon: "🐶", text: "szereted a kutyákat!" },
  { icon: "🐱", text: "inkább macskás vagy!" },
  { icon: "📱", text: "használtál már Facebookot, Instagramot vagy TikTokot!" },
  { icon: "▶️", text: "néztél már YouTube-videót!" },
  { icon: "💬", text: "használtál már Messengert!" },
  { icon: "🎧", text: "használtál már Discordot!" },
  { icon: "😂", text: "küldtél már mémet!" },
  { icon: "📹", text: "részt vettél már videóhívásban!" },
  { icon: "⛏️", text: "játszottál már Minecrafttal!" },
  {
    icon: "🎮",
    text: "játszottál már Robloxszal, Fortnite-tal vagy más online játékkal!",
  },
  { icon: "🔎", text: "kerestél már valamit Google-ben!" },
  { icon: "🤖", text: "beszélgettél már ChatGPT-vel vagy más chatbottal!" },
  { icon: "🎨", text: "láttál már AI-jal készített képet vagy videót!" },
  { icon: "🔁", text: "néztél már egy videót úgy, hogy „na jó, még egyet”!" },
];

slideTemplates.push(`
<section class="slide" id="icebreaker" data-chapter="Ismerkedés" data-notes="Enter: pörgetés">
  <div class="slide-content">
    <div class="stack">
      <p class="eyebrow">Jégtörő</p>
      <h2>Emeld fel a kezed, ha…</h2>
      <p class="wheel-question" aria-live="polite"></p>
    </div>
    <div class="wheel-stage">
      <span class="wheel-pointer"></span>
      <div class="wheel" style="--count: ${icebreakerQuestions.length}">
        ${icebreakerQuestions.map(({ icon }, index) => `<span class="wheel-label" style="--i: ${index}">${icon}</span>`).join("")}
      </div>
    </div>
  </div>
</section>
`);
