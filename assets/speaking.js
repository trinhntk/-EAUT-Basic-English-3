/* Language Cafe 2 - Speaking Practice: B1-level cue-card renderer + mic recorder widget */
(function(){
  function el(tag, cls, html){ const e = document.createElement(tag); if(cls) e.className = cls; if(html!==undefined) e.innerHTML = html; return e; }

  const UNIT_META = {
    1:{title:'Unit 1 – Relationships', ico:'👪'},
    2:{title:'Unit 2 – Living', ico:'🏙️'},
    3:{title:'Unit 3 – Travel', ico:'✈️'},
    4:{title:'Unit 4 – Socializing', ico:'🎉'},
    5:{title:'Unit 5 – Work', ico:'💼'},
    6:{title:'Unit 6 – Health', ico:'🏥'},
    7:{title:'Unit 7 – Mind', ico:'🧠'},
    8:{title:'Unit 8 – Art', ico:'🎨'},
    9:{title:'Unit 9 – Money', ico:'💰'},
    10:{title:'Unit 10 – Science and Technology', ico:'🔬'},
    11:{title:'Unit 11 – Natural World', ico:'🌋'},
    12:{title:'Unit 12 – Media', ico:'📺'}
  };

  /* ---------------- mic recorder widget ---------------- */
  function createRecorder(container, label){
    const wrap = el('div','sp-recorder');
    wrap.innerHTML = `
      <div class="sr-label">${label}</div>
      <button class="sr-btn" type="button">🎙️ Bắt đầu ghi âm</button>
      <div class="sr-timer"></div>
      <div class="sr-playback">
        <audio controls></audio>
        <button class="sr-redo" type="button">🔁 Ghi âm lại</button>
      </div>
      <div class="sr-error"></div>`;
    container.appendChild(wrap);

    const btn = wrap.querySelector('.sr-btn');
    const timerEl = wrap.querySelector('.sr-timer');
    const playbackWrap = wrap.querySelector('.sr-playback');
    const audioEl = wrap.querySelector('audio');
    const redoBtn = wrap.querySelector('.sr-redo');
    const errEl = wrap.querySelector('.sr-error');

    let mediaRecorder = null, chunks = [], stream = null, startTime = 0, tickId = null;

    function resetToStart(){
      playbackWrap.classList.remove('show');
      btn.style.display = 'inline-flex';
      btn.textContent = '🎙️ Bắt đầu ghi âm';
      btn.classList.remove('recording');
      timerEl.textContent = '';
      errEl.textContent = '';
    }

    async function startRecording(){
      errEl.textContent = '';
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){
        errEl.textContent = 'Trình duyệt này không hỗ trợ ghi âm. Hãy dùng Chrome/Edge bản mới.';
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch(e){
        errEl.textContent = 'Không thể truy cập micro. Hãy cho phép quyền micro cho trang web này.';
        return;
      }
      chunks = [];
      mediaRecorder = new MediaRecorder(stream);
      mediaRecorder.ondataavailable = ev => { if (ev.data.size > 0) chunks.push(ev.data); };
      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        audioEl.src = URL.createObjectURL(blob);
        playbackWrap.classList.add('show');
        btn.style.display = 'none';
        stream.getTracks().forEach(t=>t.stop());
        clearInterval(tickId);
        timerEl.textContent = '';
      };
      mediaRecorder.start();
      startTime = Date.now();
      btn.textContent = '⏹️ Dừng ghi âm';
      btn.classList.add('recording');
      tickId = setInterval(()=>{
        const sec = Math.floor((Date.now()-startTime)/1000);
        timerEl.textContent = `⏺️ ${sec}s`;
      }, 250);
    }
    function stopRecording(){
      if (mediaRecorder && mediaRecorder.state !== 'inactive') mediaRecorder.stop();
    }
    btn.addEventListener('click', ()=>{
      if (btn.classList.contains('recording')) stopRecording();
      else startRecording();
    });
    redoBtn.addEventListener('click', resetToStart);
  }
  window.lcCreateRecorder = createRecorder;

  /* ---------------- cue-card renderer ---------------- */
  function renderCueCard(container, topic){
    const box = el('div','sp-card');
    box.appendChild(el('div','sp-card-title', `🗣️ ${topic.title}`));

    const cue = el('div','sp-cuecard-box');
    cue.innerHTML = `<div class="sp-cuecard-prompt">${topic.cueCard.prompt}</div>
      <div class="sp-cuecard-say">You should say:</div>
      <ul>${topic.cueCard.points.map(p=>`<li>${p}</li>`).join('')}</ul>`;
    box.appendChild(cue);

    const idea = el('div','sp-idea-box');
    idea.innerHTML = `<h5>💡 Gợi ý xây dựng ý tưởng</h5>
      <ol>${topic.ideaBuilding.map(p=>`<li>${p}</li>`).join('')}</ol>`;
    box.appendChild(idea);

    box.appendChild(el('div','sp-vocab-title','📘 Từ vựng gợi ý'));
    const vocabWrap = el('div','sp-vocab-chips');
    topic.vocabulary.forEach(v=>{
      const chip = el('div','sp-vocab-chip');
      const btn = el('button','play-btn','🔊');
      btn.type = 'button';
      btn.addEventListener('click', ()=>{ if (window.lcSpeak) window.lcSpeak(v.word); });
      chip.appendChild(btn);
      chip.appendChild(el('b','', v.word+' '));
      chip.appendChild(el('span','', '— '+v.meaning));
      vocabWrap.appendChild(chip);
    });
    box.appendChild(vocabWrap);

    const modelBox = el('div','sp-model-box');
    modelBox.innerHTML = `<div class="sp-model-title">
        <button class="btn small" type="button" data-act="play">🔊 Nghe bài mẫu</button>
        <button class="btn ghost small" type="button" data-act="toggle">📄 Xem transcript</button>
      </div>
      <div class="sp-model-transcript">${topic.modelAnswer}</div>`;
    modelBox.querySelector('[data-act="play"]').addEventListener('click', ()=>{
      if (window.lcSpeak) window.lcSpeak(topic.modelAnswer, {rate:0.92});
    });
    const transcriptEl = modelBox.querySelector('.sp-model-transcript');
    modelBox.querySelector('[data-act="toggle"]').addEventListener('click', (e)=>{
      transcriptEl.classList.toggle('show');
      e.target.textContent = transcriptEl.classList.contains('show') ? '🙈 Ẩn transcript' : '📄 Xem transcript';
    });
    box.appendChild(modelBox);

    const recWrap = el('div','sp-recorders');
    box.appendChild(recWrap);
    createRecorder(recWrap, '🎙️ Ghi âm phần nói của bạn (bắt chước bài mẫu, nói theo ý của riêng bạn)');

    container.appendChild(box);
  }
  window.lcRenderCueCard = renderCueCard;

  /* ---------------- unit accordion ---------------- */
  function renderUnitSection(container, unitNum){
    const meta = UNIT_META[unitNum];
    const topics = (window.SPEAKING_DATA || {})[unitNum];
    const unitEl = el('div','sp-unit'+(topics?'':' coming-soon'));
    unitEl.innerHTML = `
      <div class="sp-unit-header">
        <div class="sp-unit-num">${unitNum}</div>
        <div class="sp-unit-titles">
          <div class="sp-unit-title">${meta.ico} ${meta.title}</div>
          <div class="sp-unit-target">${topics ? topics.length+' đề speaking' : 'Đang cập nhật'}</div>
        </div>
        <div class="sp-unit-caret">${topics ? '▾' : '🔒'}</div>
      </div>
      <div class="sp-unit-body"></div>`;
    const header = unitEl.querySelector('.sp-unit-header');
    const body = unitEl.querySelector('.sp-unit-body');
    if (topics){
      topics.forEach(topic => renderCueCard(body, topic));
      header.addEventListener('click', ()=> unitEl.classList.toggle('open'));
    } else {
      body.innerHTML = `<p style="color:#4a6484;font-weight:700;padding:14px 0 0;">Nội dung Speaking cho Unit này đang được cập nhật.</p>`;
    }
    container.appendChild(unitEl);
  }

  function initSpeakingPage(){
    const container = document.getElementById('speakingUnits');
    if (!container) return;
    for (let u=1; u<=12; u++) renderUnitSection(container, u);
    const first = container.querySelector('.sp-unit:not(.coming-soon)');
    if (first) first.classList.add('open');
  }
  document.addEventListener('DOMContentLoaded', initSpeakingPage);
})();
