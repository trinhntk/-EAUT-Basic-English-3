(function(){
  const defaultTips = [
    'Xin chào! Mình là Ice Bear ❄️',
    'Bấm nút 🔊 để nghe phát âm nhé!',
    'Làm xong một phần, nhớ bấm Kiểm tra!',
    'Giỏi quá, tiếp tục nào!',
    'Đừng quên luyện nói to từ vựng nhé 🗣️',
  ];
  const tips = (window.BEAR_TIPS && window.BEAR_TIPS.length) ? window.BEAR_TIPS : defaultTips;

  const html = `
  <div id="bear-companion">
    <div class="companion-avatar">
      <svg id="companion-bear" viewBox="0 0 120 120" data-face="neutral">
        <circle cx="60" cy="68" r="46" fill="#ffffff" stroke="#dbeeff" stroke-width="3"/>
        <circle cx="28" cy="34" r="13" fill="#ffffff" stroke="#dbeeff" stroke-width="3"/>
        <circle cx="92" cy="34" r="13" fill="#ffffff" stroke="#dbeeff" stroke-width="3"/>
        <path d="M20 86 C50 100 70 100 100 86 L97 108 C70 118 50 118 23 108 Z" fill="#2f8fe0"/>
        <ellipse cx="60" cy="78" rx="22" ry="17" fill="#ffffff" stroke="#eef6ff" stroke-width="1.5"/>
        <g class="face-neutral">
          <circle cx="48" cy="62" r="5" fill="#14161a"/>
          <circle cx="72" cy="62" r="5" fill="#14161a"/>
          <ellipse cx="60" cy="80" rx="8" ry="6" fill="#14161a"/>
          <path d="M50 92 Q60 95 70 92" stroke="#14161a" stroke-width="2.5" fill="none" stroke-linecap="round"/>
        </g>
        <g class="face-happy">
          <path d="M42 60 Q48 52 54 60" stroke="#14161a" stroke-width="3" fill="none" stroke-linecap="round"/>
          <path d="M66 60 Q72 52 78 60" stroke="#14161a" stroke-width="3" fill="none" stroke-linecap="round"/>
          <ellipse cx="60" cy="80" rx="8" ry="6" fill="#14161a"/>
          <path d="M44 88 Q60 104 76 88" stroke="#14161a" stroke-width="3" fill="none" stroke-linecap="round"/>
        </g>
        <g class="face-surprised">
          <circle cx="48" cy="62" r="7" fill="#14161a"/>
          <circle cx="72" cy="62" r="7" fill="#14161a"/>
          <circle cx="45" cy="59" r="2" fill="#fff"/>
          <circle cx="69" cy="59" r="2" fill="#fff"/>
          <ellipse cx="60" cy="86" rx="9" ry="9" fill="#14161a"/>
        </g>
        <g class="face-sleepy">
          <path d="M43 62 Q48 66 53 62" stroke="#14161a" stroke-width="3" fill="none" stroke-linecap="round"/>
          <path d="M67 62 Q72 66 77 62" stroke="#14161a" stroke-width="3" fill="none" stroke-linecap="round"/>
          <ellipse cx="60" cy="80" rx="7" ry="5" fill="#14161a"/>
          <text x="80" y="42" font-size="14">z</text>
          <text x="90" y="30" font-size="10">z</text>
        </g>
      </svg>
    </div>
    <div class="bubble" id="bearBubble"></div>
  </div>`;

  document.addEventListener('DOMContentLoaded', init);
  if (document.readyState === 'interactive' || document.readyState === 'complete') init();

  let inited = false;
  function init(){
    if (inited) return;
    inited = true;
    const mount = document.createElement('div');
    mount.innerHTML = html;
    document.body.appendChild(mount.firstElementChild);

    const bear = document.getElementById('companion-bear');
    const bubble = document.getElementById('bearBubble');
    const companion = document.getElementById('bear-companion');

    let tipI = 0;
    function setBubble(text, face){
      face = face || 'neutral';
      bubble.classList.remove('show');
      bear.dataset.face = face;
      setTimeout(()=>{ bubble.textContent = text; bubble.classList.add('show'); }, 150);
      if (face !== 'neutral'){
        setTimeout(()=>{ if(bear.dataset.face===face) bear.dataset.face = 'neutral'; }, 2600);
      }
    }
    window.bearSay = setBubble;

    setTimeout(()=> setBubble(tips[0]), 600);
    setInterval(()=>{
      tipI = (tipI+1) % tips.length;
      if (bear.dataset.face === 'neutral') setBubble(tips[tipI]);
    }, 9000);

    companion.addEventListener('click', ()=>{
      const faces = ['happy','surprised'];
      const f = faces[Math.floor(Math.random()*faces.length)];
      const msgs = { happy:'Hihi, cố lên nha 💙', surprised:'Ơ! Giật cả mình 😮' };
      setBubble(msgs[f], f);
    });

    let idleTimer;
    function resetIdle(){
      clearTimeout(idleTimer);
      idleTimer = setTimeout(()=> setBubble('Zzz... làm bài tiếp đi nào 😴','sleepy'), 50000);
    }
    ['mousemove','keydown','scroll','click'].forEach(ev=> document.addEventListener(ev, resetIdle));
    resetIdle();

    window.bearCelebrate = function(){
      companion.classList.add('celebrate');
      bear.dataset.face = 'happy';
      setTimeout(()=> companion.classList.remove('celebrate'), 1300);
      const colors = ['#2f8fe0','#ffce54','#4cc98a','#ff9a6a','#ffffff'];
      for(let i=0;i<24;i++){
        const p = document.createElement('div');
        p.className = 'confetti-piece';
        p.style.left = (45 + Math.random()*10) + 'vw';
        p.style.background = colors[Math.floor(Math.random()*colors.length)];
        p.style.transform = `rotate(${Math.random()*360}deg)`;
        document.body.appendChild(p);
        const dur = 900 + Math.random()*700;
        const dx = (Math.random()-0.5)*300;
        p.animate([
          { transform:`translate(0,0) rotate(0deg)`, opacity:1 },
          { transform:`translate(${dx}px, ${window.innerHeight*0.8}px) rotate(${360+Math.random()*360}deg)`, opacity:0 }
        ], { duration: dur, easing:'ease-out' });
        setTimeout(()=> p.remove(), dur+50);
      }
    };
  }
})();
