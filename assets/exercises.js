/* Language Cafe - shared exercise engine (TTS, scoring, progress) */
(function(){
  const PROGRESS_KEY = 'lc_progress_v1';
  const XP_KEY = 'lc_xp_v1';

  /* ---------------- TTS ---------------- */
  let voices = [];
  function loadVoices(){ voices = window.speechSynthesis ? window.speechSynthesis.getVoices() : []; }
  if (window.speechSynthesis){
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }
  function pickVoice(){
    // Only ever consider real English voices - never fall back to a non-English
    // voice (on some Windows/browser setups voices[0] can be a Vietnamese voice,
    // which reads English text with the wrong phonetics and sounds badly robotic).
    const englishVoices = voices.filter(v => /^en/i.test(v.lang));
    if (!englishVoices.length) return null;
    const prefOrder = [
      // Modern neural/cloud voices sound far more human than classic desktop ones.
      v => /natural|neural|online/i.test(v.name),
      v => /Google US English|Google UK English/i.test(v.name),
      v => /en-US/i.test(v.lang) && /female|Samantha|Zira|Aria|Jenny/i.test(v.name),
      v => /en-US/i.test(v.lang),
      v => /en-GB/i.test(v.lang),
    ];
    for (const test of prefOrder){ const found = englishVoices.find(test); if (found) return found; }
    return englishVoices[0];
  }
  function speak(text, opts){
    opts = opts || {};
    if (!window.speechSynthesis) { alert('Trình duyệt của bạn không hỗ trợ phát âm. Hãy dùng Chrome/Edge mới nhất.'); return; }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    const v = pickVoice();
    if (v) u.voice = v;
    u.rate = opts.rate || 0.92;
    u.pitch = opts.pitch || 1;
    window.speechSynthesis.speak(u);
  }
  window.lcSpeak = speak;

  function speakSequence(lines, opts, onDone){
    opts = opts || {};
    if (!window.speechSynthesis) { alert('Trình duyệt của bạn không hỗ trợ phát âm.'); return; }
    window.speechSynthesis.cancel();
    let i = 0;
    function next(){
      if (i >= lines.length){ if (onDone) onDone(); return; }
      const line = lines[i++];
      const u = new SpeechSynthesisUtterance(typeof line === 'string' ? line : line.text);
      u.lang = 'en-US';
      const v = pickVoice();
      if (v) u.voice = v;
      u.rate = opts.rate || 0.92;
      u.pitch = (line.speaker === 'B') ? 1.18 : 1;
      u.onend = next;
      window.speechSynthesis.speak(u);
    }
    next();
  }
  window.lcSpeakSequence = speakSequence;

  /* ---------------- normalize / compare ---------------- */
  function norm(s){
    return (s||'').toString().toLowerCase().trim()
      .replace(/[.,!?;:'"]/g,'')
      .replace(/\s+/g,' ');
  }
  window.lcNorm = norm;

  /* ---------------- progress ---------------- */
  function getUnitSections(unitId){
    try { return JSON.parse(localStorage.getItem('lc_unit_'+unitId+'_sections')) || []; } catch(e){ return []; }
  }
  function setUnitSections(unitId, arr){
    localStorage.setItem('lc_unit_'+unitId+'_sections', JSON.stringify(arr));
  }
  function addXP(n){
    const cur = parseInt(localStorage.getItem(XP_KEY)||'0',10) + n;
    localStorage.setItem(XP_KEY, cur);
  }
  function markSectionDone(unitId, unitNum, key, totalSections){
    const done = getUnitSections(unitId);
    if (!done.includes(key)) {
      done.push(key);
      setUnitSections(unitId, done);
      addXP(5);
    }
    const navLink = document.querySelector(`.section-nav a[href="#${key}"]`);
    if (navLink) navLink.classList.add('done');
    const badge = document.querySelector(`#${key} .done-badge`);
    if (badge){ badge.classList.add('active'); badge.textContent = '✓ Đã hoàn thành'; }
    updateProgressChip();
    if (window.lcSyncProgress) window.lcSyncProgress('section_done', `Unit ${unitNum} - ${key}`);
    if (done.length >= totalSections) completeUnit(unitId, unitNum, totalSections);
  }
  function updateProgressChip(){
    const el = document.getElementById('unitSectionCount');
    if (!el) return;
    const unitId = document.body.dataset.unitId;
    const done = getUnitSections(unitId).length;
    const total = parseInt(document.body.dataset.totalSections || '5', 10);
    el.textContent = done + '/' + total;
  }
  function completeUnit(unitId, unitNum, totalSections){
    let prog = [];
    try { prog = JSON.parse(localStorage.getItem(PROGRESS_KEY)) || []; } catch(e){}
    if (!prog.includes(unitNum)) {
      prog.push(unitNum);
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(prog));
      addXP(30);
    }
    if (window.bearCelebrate) window.bearCelebrate();
    if (window.bearSay) window.bearSay('🎉 Tuyệt vời! Bạn đã hoàn thành cả Unit này!', 'happy');
    const finishMsg = document.getElementById('finishMsg');
    if (finishMsg) finishMsg.classList.add('show');
    if (window.lcSyncProgress) window.lcSyncProgress('unit_complete', `Hoàn thành Unit ${unitNum}`);
  }
  window.lcMarkSectionDone = markSectionDone;
  window.lcUpdateProgressChip = updateProgressChip;

  document.addEventListener('DOMContentLoaded', updateProgressChip);

  /* ---------------- renderers ---------------- */

  function el(tag, cls, html){
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html !== undefined) e.innerHTML = html;
    return e;
  }

  function renderVocabGrid(container, items){
    const grid = el('div','vocab-grid');
    items.forEach(it=>{
      const card = el('div','vocab-card');
      const btn = el('button','play-btn','🔊');
      btn.type = 'button';
      btn.addEventListener('click', ()=> speak(it.word));
      const text = el('div','vocab-text', `<b>${it.word}</b><span>${it.meaning}</span>`);
      card.appendChild(btn); card.appendChild(text);
      grid.appendChild(card);
    });
    container.appendChild(grid);
  }
  window.lcRenderVocabGrid = renderVocabGrid;

  function renderPhraseList(container, items){
    const list = el('div','phrase-list');
    items.forEach(it=>{
      const row = el('div','phrase-item');
      const btn = el('button','play-btn','🔊');
      btn.type = 'button';
      btn.addEventListener('click', ()=> speak(it.en));
      const txt = el('div','', `<div class="en">${it.en}</div><div class="vi">${it.vi}</div>`);
      row.appendChild(btn); row.appendChild(txt);
      list.appendChild(row);
    });
    container.appendChild(list);
  }
  window.lcRenderPhraseList = renderPhraseList;

  function renderSpellingSet(container, words, opts){
    opts = opts || {};
    const list = el('div','spelling-list');
    const inputs = [];
    words.forEach(w=>{
      const word = typeof w === 'string' ? w : w.word;
      const row = el('div','spelling-item');
      const btn = el('button','play-btn','🔊');
      btn.type = 'button';
      btn.addEventListener('click', ()=> speak(word));
      const input = document.createElement('input');
      input.type = 'text';
      input.placeholder = 'Gõ từ bạn nghe được...';
      input.autocomplete = 'off';
      input.spellcheck = false;
      const fb = el('span','fb','');
      row.appendChild(btn); row.appendChild(input); row.appendChild(fb);
      list.appendChild(row);
      inputs.push({input, fb, word});
    });
    container.appendChild(list);

    const bar = el('div','score-bar');
    const scorePill = el('span','pill','Chưa kiểm tra');
    const checkBtn = el('button','btn small','Kiểm tra chính tả');
    const resetBtn = el('button','btn ghost small','Làm lại');
    checkBtn.type = 'button'; resetBtn.type='button';
    bar.appendChild(scorePill); bar.appendChild(checkBtn); bar.appendChild(resetBtn);
    container.appendChild(bar);

    checkBtn.addEventListener('click', ()=>{
      let correct = 0;
      inputs.forEach(({input, fb, word})=>{
        const ok = norm(input.value) === norm(word);
        if (ok) { correct++; fb.textContent='✅'; fb.className='fb ok'; input.style.borderColor='var(--accent-green)'; }
        else { fb.textContent='❌'; fb.className='fb bad'; input.style.borderColor='var(--accent-red)'; input.placeholder = word; }
      });
      scorePill.textContent = `Điểm: ${correct}/${inputs.length}`;
      if (opts.sectionKey) markSectionDone(opts.unitId, opts.unitNum, opts.sectionKey, opts.total);
    });
    resetBtn.addEventListener('click', ()=>{
      inputs.forEach(({input, fb, word})=>{ input.value=''; input.style.borderColor=''; fb.textContent=''; input.placeholder='Gõ từ bạn nghe được...'; });
      scorePill.textContent = 'Chưa kiểm tra';
    });
  }
  window.lcRenderSpellingSet = renderSpellingSet;

  function renderMCQSet(container, questions, opts){
    opts = opts || {};
    const state = questions.map(()=> null);
    questions.forEach((q, qi)=>{
      const item = el('div','q-item');
      item.appendChild(el('div','q-text', `${qi+1}. ${q.text}`));
      const optWrap = el('div','q-options');
      q.options.forEach((optText, oi)=>{
        const b = el('button','opt-btn', optText);
        b.type='button';
        b.addEventListener('click', ()=>{
          if (item.dataset.locked) return;
          state[qi] = oi;
          optWrap.querySelectorAll('.opt-btn').forEach(x=>x.classList.remove('selected'));
          b.classList.add('selected');
        });
        optWrap.appendChild(b);
      });
      item.appendChild(optWrap);
      const note = el('div','q-answer-note', q.note || '');
      item.appendChild(note);
      container.appendChild(item);
    });

    const bar = el('div','score-bar');
    const scorePill = el('span','pill','Chưa kiểm tra');
    const checkBtn = el('button','btn small','Kiểm tra');
    const resetBtn = el('button','btn ghost small','Làm lại');
    checkBtn.type='button'; resetBtn.type='button';
    bar.appendChild(scorePill); bar.appendChild(checkBtn); bar.appendChild(resetBtn);
    container.appendChild(bar);

    const items = container.querySelectorAll('.q-item');
    checkBtn.addEventListener('click', ()=>{
      let correct = 0;
      items.forEach((item, qi)=>{
        item.dataset.locked = '1';
        const q = questions[qi];
        const buttons = item.querySelectorAll('.opt-btn');
        buttons.forEach(b=> b.disabled = true);
        if (state[qi] === q.answer) correct++;
        buttons.forEach((b, oi)=>{
          if (oi === q.answer) b.classList.add('correct');
          else if (oi === state[qi]) b.classList.add('incorrect');
        });
        if (q.note) item.querySelector('.q-answer-note').classList.add('show');
      });
      scorePill.textContent = `Điểm: ${correct}/${questions.length}`;
      if (opts.sectionKey) markSectionDone(opts.unitId, opts.unitNum, opts.sectionKey, opts.total);
    });
    resetBtn.addEventListener('click', ()=>{
      items.forEach((item, qi)=>{
        item.dataset.locked = '';
        state[qi] = null;
        item.querySelectorAll('.opt-btn').forEach(b=>{ b.disabled=false; b.classList.remove('selected','correct','incorrect'); });
        item.querySelector('.q-answer-note').classList.remove('show');
      });
      scorePill.textContent = 'Chưa kiểm tra';
    });
  }
  window.lcRenderMCQSet = renderMCQSet;

  function renderFillBlankSet(container, questions, opts){
    opts = opts || {};
    const inputs = [];
    questions.forEach((q, qi)=>{
      const item = el('div','q-item');
      const textLine = el('div','q-text');
      textLine.appendChild(document.createTextNode(`${qi+1}. ${q.pre} `));
      const input = document.createElement('input');
      input.type = 'text'; input.autocomplete='off'; input.spellcheck=false;
      input.style.width = (q.width || 110) + 'px';
      textLine.appendChild(input);
      textLine.appendChild(document.createTextNode(' ' + (q.post || '')));
      item.appendChild(textLine);
      const note = el('div','q-answer-note', q.note || ('Đáp án: ' + q.answers[0]));
      item.appendChild(note);
      container.appendChild(item);
      inputs.push({input, item, q, note});
    });

    const bar = el('div','score-bar');
    const scorePill = el('span','pill','Chưa kiểm tra');
    const checkBtn = el('button','btn small','Kiểm tra');
    const resetBtn = el('button','btn ghost small','Làm lại');
    checkBtn.type='button'; resetBtn.type='button';
    bar.appendChild(scorePill); bar.appendChild(checkBtn); bar.appendChild(resetBtn);
    container.appendChild(bar);

    checkBtn.addEventListener('click', ()=>{
      let correct = 0;
      inputs.forEach(({input, q, note})=>{
        const ok = q.answers.some(a=> norm(a) === norm(input.value));
        input.classList.remove('correct','incorrect');
        input.classList.add(ok ? 'correct' : 'incorrect');
        input.disabled = true;
        if (ok) correct++; else note.classList.add('show');
      });
      scorePill.textContent = `Điểm: ${correct}/${questions.length}`;
      if (opts.sectionKey) markSectionDone(opts.unitId, opts.unitNum, opts.sectionKey, opts.total);
    });
    resetBtn.addEventListener('click', ()=>{
      inputs.forEach(({input, note})=>{
        input.value=''; input.disabled=false; input.classList.remove('correct','incorrect'); note.classList.remove('show');
      });
      scorePill.textContent = 'Chưa kiểm tra';
    });
  }
  window.lcRenderFillBlankSet = renderFillBlankSet;

  function shuffle(arr){
    const a = arr.slice();
    for (let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; }
    return a;
  }

  function renderWordOrderSet(container, items, opts){
    opts = opts || {};
    const states = [];
    items.forEach((it, idx)=>{
      const wrap = el('div','wo-item');
      wrap.appendChild(el('span','wo-num', `Câu ${idx+1}:`));
      const answerBox = el('div','wo-answer','');
      const bank = el('div','wo-bank','');
      wrap.appendChild(answerBox);
      wrap.appendChild(bank);
      const result = el('div','wo-result','');
      wrap.appendChild(result);
      container.appendChild(wrap);

      const order = shuffle(it.words.map((w,i)=>i));
      const placed = [];
      function renderChips(){
        bank.innerHTML=''; answerBox.innerHTML='';
        order.forEach(i=>{
          const used = placed.includes(i);
          const chip = el('button','word-chip'+(used?' used':''), it.words[i]);
          chip.type='button';
          chip.disabled = used;
          chip.addEventListener('click', ()=>{ placed.push(i); renderChips(); });
          bank.appendChild(chip);
        });
        placed.forEach((i, pi)=>{
          const chip = el('button','word-chip placed', it.words[i]);
          chip.type='button';
          chip.addEventListener('click', ()=>{ placed.splice(pi,1); renderChips(); });
          answerBox.appendChild(chip);
        });
      }
      renderChips();
      states.push({placed, words: it.words, answer: it.answer, renderChips});
    });

    const bar = el('div','score-bar');
    const scorePill = el('span','pill','Chưa kiểm tra');
    const checkBtn = el('button','btn small','Kiểm tra tất cả');
    const resetBtn = el('button','btn ghost small','Làm lại');
    checkBtn.type='button'; resetBtn.type='button';
    bar.appendChild(scorePill); bar.appendChild(checkBtn); bar.appendChild(resetBtn);
    container.appendChild(bar);

    const wrapEls = container.querySelectorAll('.wo-item');
    checkBtn.addEventListener('click', ()=>{
      let correct = 0;
      wrapEls.forEach((wrap, idx)=>{
        const st = states[idx];
        const built = st.placed.map(i=> st.words[i]).join(' ');
        const ok = norm(built) === norm(st.answer);
        const result = wrap.querySelector('.wo-result');
        if (ok){ correct++; result.textContent='✅ Chính xác!'; result.className='wo-result ok'; }
        else { result.textContent='❌ Chưa đúng. Đáp án: ' + st.answer; result.className='wo-result bad'; }
      });
      scorePill.textContent = `Điểm: ${correct}/${items.length}`;
      if (opts.sectionKey) markSectionDone(opts.unitId, opts.unitNum, opts.sectionKey, opts.total);
    });
    resetBtn.addEventListener('click', ()=>{
      states.forEach(st=>{ st.placed.length = 0; st.renderChips(); });
      wrapEls.forEach((wrap)=>{ wrap.querySelector('.wo-result').textContent=''; });
      scorePill.textContent = 'Chưa kiểm tra';
    });
  }
  window.lcRenderWordOrderSet = renderWordOrderSet;

  /* ---------------- matching headings (reading Task 3 style) ---------------- */
  function renderMatchHeadingsSet(container, data, opts){
    opts = opts || {};
    const paragraphs = data.paragraphs; // [{text, correctHeading: index into data.headings}]
    const headings = data.headings; // array of heading strings (may include 1-2 extra distractors)
    const rows = [];
    paragraphs.forEach((p, idx)=>{
      const wrap = el('div','mh-item');
      wrap.appendChild(el('span','mh-para-label', `Đoạn ${idx+1}`));
      wrap.appendChild(el('div','mh-para-text', p.text));
      const select = document.createElement('select');
      select.className = 'mh-select';
      const optDefault = document.createElement('option');
      optDefault.value = ''; optDefault.textContent = '-- Chọn tiêu đề phù hợp --';
      select.appendChild(optDefault);
      headings.forEach((h, hi)=>{
        const o = document.createElement('option');
        o.value = String(hi); o.textContent = h;
        select.appendChild(o);
      });
      wrap.appendChild(select);
      const result = el('div','mh-result','');
      wrap.appendChild(result);
      container.appendChild(wrap);
      rows.push({select, result, correct: p.correctHeading});
    });

    const bar = el('div','score-bar');
    const scorePill = el('span','pill','Chưa kiểm tra');
    const checkBtn = el('button','btn small','Kiểm tra');
    const resetBtn = el('button','btn ghost small','Làm lại');
    checkBtn.type='button'; resetBtn.type='button';
    bar.appendChild(scorePill); bar.appendChild(checkBtn); bar.appendChild(resetBtn);
    container.appendChild(bar);

    checkBtn.addEventListener('click', ()=>{
      let correct = 0;
      rows.forEach(({select, result, correct: ans})=>{
        select.disabled = true;
        select.classList.remove('correct','incorrect');
        const ok = select.value !== '' && parseInt(select.value,10) === ans;
        select.classList.add(ok ? 'correct' : 'incorrect');
        if (ok){ correct++; result.textContent='✅ Chính xác!'; result.className='mh-result ok'; }
        else { result.textContent='❌ Chưa đúng. Đáp án: ' + headings[ans]; result.className='mh-result bad'; }
      });
      scorePill.textContent = `Điểm: ${correct}/${rows.length}`;
      if (opts.sectionKey) markSectionDone(opts.unitId, opts.unitNum, opts.sectionKey, opts.total);
    });
    resetBtn.addEventListener('click', ()=>{
      rows.forEach(({select, result})=>{
        select.disabled = false; select.value = ''; select.classList.remove('correct','incorrect');
        result.textContent = ''; result.className = 'mh-result';
      });
      scorePill.textContent = 'Chưa kiểm tra';
    });
  }
  window.lcRenderMatchHeadingsSet = renderMatchHeadingsSet;

  /* ---------------- guided sentence writing (free text, self-check) ---------------- */
  function renderGuidedSentences(container, items, opts){
    opts = opts || {};
    items.forEach((it, idx)=>{
      const wrap = el('div','wo-item');
      wrap.appendChild(el('div','wo-num', `Câu ${idx+1}: ${it.prompt}`));
      const ta = document.createElement('textarea');
      ta.className = 'writing-area'; ta.style.minHeight = '54px';
      ta.placeholder = 'Viết câu của bạn ở đây...';
      wrap.appendChild(ta);
      const revealBtn = el('button','btn ghost small','💡 Xem câu gợi ý');
      revealBtn.type = 'button';
      const sample = el('div','q-answer-note', 'Gợi ý: ' + it.sample);
      revealBtn.addEventListener('click', ()=> sample.classList.toggle('show'));
      wrap.appendChild(revealBtn);
      wrap.appendChild(sample);
      container.appendChild(wrap);
    });
    const bar = el('div','score-bar');
    const note = el('span','pill','Tự viết rồi nhờ giáo viên chấm nhé!');
    const doneBtn = el('button','btn success small','✅ Mình đã viết xong');
    doneBtn.type = 'button';
    doneBtn.addEventListener('click', ()=>{
      doneBtn.disabled = true; doneBtn.textContent = '✓ Đã hoàn thành';
      if (opts.sectionKey) markSectionDone(opts.unitId, opts.unitNum, opts.sectionKey, opts.total);
    });
    bar.appendChild(note); bar.appendChild(doneBtn);
    container.appendChild(bar);
  }
  window.lcRenderGuidedSentences = renderGuidedSentences;

  /* ---------------- paragraph / essay writing task ---------------- */
  function renderParagraphTask(container, opts){
    opts = opts || {};
    const guide = el('div','guide-box');
    guide.innerHTML = `<h4>📝 Dàn ý gợi ý</h4>`;
    const ol = document.createElement('ol');
    (opts.outline||[]).forEach(line=>{ const li = document.createElement('li'); li.textContent = line; ol.appendChild(li); });
    guide.appendChild(ol);
    if (opts.connectors && opts.connectors.length){
      const p = el('p','', '<b>Từ nối gợi ý:</b> ' + opts.connectors.map(c=>`<code>${c}</code>`).join(', '));
      p.style.marginTop = '10px';
      guide.appendChild(p);
    }
    container.appendChild(guide);

    const ta = document.createElement('textarea');
    ta.className = 'writing-area';
    ta.placeholder = opts.placeholder || 'Viết bài của bạn ở đây...';
    container.appendChild(ta);

    const wc = el('div','section-desc', `0 từ ${opts.wordTarget ? '(mục tiêu: khoảng ' + opts.wordTarget + ' từ)' : ''}`);
    wc.style.margin = '8px 0';
    container.appendChild(wc);
    ta.addEventListener('input', ()=>{
      const n = ta.value.trim().split(/\s+/).filter(Boolean).length;
      wc.textContent = `${n} từ ${opts.wordTarget ? '(mục tiêu: khoảng ' + opts.wordTarget + ' từ)' : ''}`;
    });

    const bar = el('div','score-bar');
    const revealBtn = el('button','btn ghost small','💡 Xem bài mẫu');
    revealBtn.type = 'button';
    const doneBtn = el('button','btn success small','✅ Mình đã viết xong');
    doneBtn.type = 'button';
    bar.appendChild(revealBtn); bar.appendChild(doneBtn);
    container.appendChild(bar);

    const sample = el('div','passage-box','<b>Bài mẫu:</b><br>' + (opts.sample||''));
    sample.style.display = 'none';
    container.appendChild(sample);
    revealBtn.addEventListener('click', ()=>{
      sample.style.display = sample.style.display === 'none' ? 'block' : 'none';
    });
    doneBtn.addEventListener('click', ()=>{
      doneBtn.disabled = true; doneBtn.textContent = '✓ Đã hoàn thành';
      if (opts.sectionKey) markSectionDone(opts.unitId, opts.unitNum, opts.sectionKey, opts.total);
    });
  }
  window.lcRenderParagraphTask = renderParagraphTask;

})();
