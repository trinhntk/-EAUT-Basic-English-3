/* Language Cafe - Writing Task 7: gated-scaffold writing practice (social media post, blog post, online review, postcard) */
(function(){
  function el(tag, cls, html){ const e = document.createElement(tag); if(cls) e.className = cls; if(html!==undefined) e.innerHTML = html; return e; }
  function wordCount(text){ return (text||'').trim().split(/\s+/).filter(Boolean).length; }

  const GENRE_META = {
    social:   { label:'Social media post', icon:'📱', cls:'social',
                open:'Câu mở thu hút / chào người đọc (Hi everyone!, Hey guys!...)',
                body:'2–3 ý trả lời các câu gợi ý của đề',
                close:'Câu hỏi cho người đọc hoặc hashtag (#...)' },
    blog:     { label:'Blog post', icon:'📝', cls:'blog',
                open:'Tiêu đề (in đậm) + câu giới thiệu chủ đề',
                body:'Các ý chia đoạn rõ ràng (có thể xuống dòng theo từng ý nhỏ)',
                close:'Câu kết / nêu cảm nghĩ' },
    review:   { label:'Online review', icon:'⭐', cls:'review',
                open:'Tên địa điểm / sản phẩm, có thể kèm số sao (VD: Rating: 4/5)',
                body:'Ưu điểm, nhược điểm, chi tiết cụ thể',
                close:'Lời khuyên: có nên đi / mua không (I recommend...)' },
    postcard: { label:'Postcard', icon:'📮', cls:'postcard',
                open:'Lời chào (Dear ..., Hi ...)',
                body:'Đang ở đâu, đang làm gì, cảm nhận của bạn',
                close:'Lời chào cuối + tên (Love, / See you soon, ...)' },
    email:    { label:'Email', icon:'✉️', cls:'email',
                open:'Lời chào (Hi.../Dear...) + câu giới thiệu chủ đề email',
                body:'Trả lời đủ các ý chính theo gợi ý ngữ pháp/expressions của đề',
                close:'Câu kết + lời chào tạm biệt (Write back soon! / Best wishes,)' },
  };

  function buildScaffoldHTML(t, meta, heading){
    if (t.customGuide && t.customGuide.length){
      const grammarHTML = (t.grammarNotes && t.grammarNotes.length)
        ? `<h5>📚 Ngữ pháp trọng tâm</h5><ul style="margin:0 0 10px;padding-left:18px;">${t.grammarNotes.map(g=>`<li style="margin-bottom:4px;">${g}</li>`).join('')}</ul>`
        : '';
      const guideHTML = t.customGuide.map(section => `
        <div class="wt7-scaffold-row" style="align-items:flex-start;">
          <b>${section.label}:</b>
          <span>${section.items.join(' &nbsp;|&nbsp; ')}</span>
        </div>`).join('');
      return `<h5>${heading}</h5>${grammarHTML}${guideHTML}`;
    }
    return `<h5>${heading}</h5>
      <div class="wt7-scaffold-row"><b>Mở bài:</b><span>${meta.open}</span></div>
      <div class="wt7-scaffold-row"><b>Thân bài:</b><span>${meta.body}</span></div>
      <div class="wt7-scaffold-row"><b>Kết bài:</b><span>${meta.close}</span></div>`;
  }

  const STEP_LABELS = ['Đọc đề & gợi ý', 'Lập dàn ý', 'Viết bài hoàn chỉnh', 'Tự kiểm tra & Bài mẫu'];

  function lsGet(key, fallback){ try { const v = localStorage.getItem(key); return v===null ? fallback : v; } catch(e){ return fallback; } }
  function lsSet(key, val){ try { localStorage.setItem(key, val); } catch(e){} }
  function lsGetJSON(key, fallback){ try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch(e){ return fallback; } }
  function lsSetJSON(key, val){ try { localStorage.setItem(key, JSON.stringify(val)); } catch(e){} }

  function renderWritingTask7Set(container, tasks, opts){
    opts = opts || {};
    const unitId = opts.unitId;

    const wrap = el('div','wt7-wrap');
    const taskCardsWrap = el('div','wt7-tasks');
    const panelWrap = el('div');
    wrap.appendChild(taskCardsWrap);
    wrap.appendChild(panelWrap);
    container.appendChild(wrap);

    let activeIndex = 0;

    function taskDoneKey(t){ return `lc_wt7_done_${unitId}_${t.id}`; }
    function taskStepKey(t){ return `lc_wt7_step_${unitId}_${t.id}`; }
    function taskDraftKey(t){ return `lc_wt7_draft_${unitId}_${t.id}`; }
    function taskOutlineKey(t){ return `lc_wt7_outline_${unitId}_${t.id}`; }
    function isDone(t){ return lsGet(taskDoneKey(t)) === '1'; }

    function renderTaskCards(){
      taskCardsWrap.innerHTML = '';
      tasks.forEach((t, i)=>{
        const meta = GENRE_META[t.genre];
        const card = el('div','wt7-task-card'+(i===activeIndex?' active':''));
        card.innerHTML = `
          ${isDone(t) ? '<span class="wt7-done-badge">✓ Xong</span>' : ''}
          <span class="wt7-genre-tag ${meta.cls}">${meta.icon} ${meta.label}</span>
          <div class="wt7-task-title">${t.title}</div>`;
        card.addEventListener('click', ()=>{ activeIndex = i; renderTaskCards(); renderPanel(); });
        taskCardsWrap.appendChild(card);
      });
    }

    function markOverallDone(){
      if (opts.sectionKey) {
        if (window.lcMarkSectionDone) window.lcMarkSectionDone(opts.unitId, opts.unitNum, opts.sectionKey, opts.total);
      }
    }

    function renderStepper(step){
      const stepper = el('div','wt7-stepper');
      STEP_LABELS.forEach((label, i)=>{
        if (i>0){
          const sep = el('div','wt7-step-sep'+(i<=step?' done':''));
          stepper.appendChild(sep);
        }
        const dotWrap = el('div');
        dotWrap.style.display='flex'; dotWrap.style.flexDirection='column'; dotWrap.style.alignItems='center'; dotWrap.style.gap='4px';
        const dot = el('div','wt7-step-dot'+(i<step?' done':(i===step?' current':'')), i<step?'✓':(i+1));
        const lbl = el('div','wt7-step-label', label);
        dotWrap.appendChild(dot); dotWrap.appendChild(lbl);
        stepper.appendChild(dotWrap);
      });
      return stepper;
    }

    function renderPanel(){
      panelWrap.innerHTML = '';
      const t = tasks[activeIndex];
      const meta = GENRE_META[t.genre];
      const maxStep = parseInt(lsGet(taskStepKey(t), '0'), 10);
      const step = Math.min(maxStep, 3);

      panelWrap.appendChild(renderStepper(step));

      const panel = el('div','wt7-panel');
      panelWrap.appendChild(panel);

      function goToStep(n){
        const cur = parseInt(lsGet(taskStepKey(t), '0'), 10);
        if (n > cur) lsSet(taskStepKey(t), String(n));
        renderPanel();
      }

      if (step === 0){
        panel.innerHTML = `<h4>${meta.icon} ${t.title}</h4>`;
        const promptBox = el('div','wt7-prompt-box', `${t.prompt}<div class="wt7-word-target">✍️ Viết khoảng ${t.wordTargetLabel || '60–80 từ'}.</div>`);
        panel.appendChild(promptBox);
        const qList = el('ul','wt7-questions');
        t.questions.forEach(q=> qList.appendChild(el('li','',q)));
        panel.appendChild(el('p','', '<b style="color:var(--blue-700);">Gợi ý trả lời các câu hỏi trên:</b>'));
        panel.appendChild(qList);
        const scaffold = el('div','wt7-scaffold-box');
        scaffold.innerHTML = buildScaffoldHTML(t, meta, `📐 Bố cục cho thể loại "${meta.label}"`);
        panel.appendChild(scaffold);
        const navRow = el('div','wt7-nav-row');
        const nextBtn = el('button','btn','Bắt đầu lập dàn ý ▶');
        nextBtn.type='button';
        nextBtn.addEventListener('click', ()=> goToStep(1));
        navRow.appendChild(el('span')); navRow.appendChild(nextBtn);
        panel.appendChild(navRow);
      }

      else if (step === 1){
        panel.innerHTML = `<h4>🗂️ Lập dàn ý cho: ${t.title}</h4>`;
        const savedOutline = lsGetJSON(taskOutlineKey(t), ['','','']);
        const inputs = [];
        t.questions.forEach((q, qi)=>{
          const item = el('div','wt7-outline-item');
          item.appendChild(el('label','', `${qi+1}. ${q}`));
          const ta = document.createElement('textarea');
          ta.placeholder = 'Ghi nhanh ý tưởng của bạn (không cần viết câu hoàn chỉnh)...';
          ta.value = savedOutline[qi] || '';
          item.appendChild(ta);
          panel.appendChild(item);
          inputs.push(ta);
        });
        const navRow = el('div','wt7-nav-row');
        const backBtn = el('button','btn ghost','◀ Quay lại đề bài');
        backBtn.type='button';
        backBtn.addEventListener('click', ()=> renderPanel());
        const nextBtn = el('button','btn','Viết bài hoàn chỉnh ▶');
        nextBtn.type='button';
        nextBtn.addEventListener('click', ()=>{
          lsSetJSON(taskOutlineKey(t), inputs.map(i=>i.value));
          goToStep(2);
        });
        navRow.appendChild(backBtn); navRow.appendChild(nextBtn);
        panel.appendChild(navRow);
      }

      else if (step === 2){
        panel.innerHTML = `<h4>✍️ Viết bài hoàn chỉnh: ${t.title}</h4>`;
        const scaffold = el('div','wt7-scaffold-box');
        scaffold.innerHTML = buildScaffoldHTML(t, meta, `📐 Nhắc lại bố cục "${meta.label}"`);
        panel.appendChild(scaffold);
        const ta = document.createElement('textarea');
        ta.className = 'wt7-draft-area';
        ta.placeholder = 'Viết bài của bạn ở đây (dựa theo dàn ý bạn vừa lập)...';
        ta.value = lsGet(taskDraftKey(t), '');
        panel.appendChild(ta);
        const wc = el('div','wt7-wordcount','0 từ');
        panel.appendChild(wc);
        const wordMin = t.wordMin != null ? t.wordMin : 55;
        const wordMax = t.wordMax === undefined ? 90 : t.wordMax;
        const warnMin = Math.round(wordMin * 0.55);
        function updateWc(){
          const n = wordCount(ta.value);
          wc.textContent = `${n} từ (mục tiêu: ${t.wordTargetLabel || '60–80 từ'})`;
          const ok = wordMax ? (n>=wordMin && n<=wordMax) : (n>=wordMin);
          wc.className = 'wt7-wordcount ' + (ok ? 'ok' : (n>=warnMin ? 'warn' : 'bad'));
        }
        updateWc();
        ta.addEventListener('input', ()=>{ lsSet(taskDraftKey(t), ta.value); updateWc(); });
        const navRow = el('div','wt7-nav-row');
        const backBtn = el('button','btn ghost','◀ Xem lại dàn ý');
        backBtn.type='button';
        backBtn.addEventListener('click', ()=> renderPanel());
        const nextBtn = el('button','btn','Hoàn thành bài viết ▶');
        nextBtn.type='button';
        nextBtn.addEventListener('click', ()=> goToStep(3));
        navRow.appendChild(backBtn); navRow.appendChild(nextBtn);
        panel.appendChild(navRow);
      }

      else if (step === 3){
        panel.innerHTML = `<h4>✅ Tự kiểm tra: ${t.title}</h4>`;
        const draft = lsGet(taskDraftKey(t), '');
        if (draft.trim()){
          const draftPreview = el('div','wt7-prompt-box', draft.replace(/\n/g,'<br>'));
          panel.appendChild(draftPreview);
        }
        const checklist = el('ul','wt7-checklist');
        const checkItems = [
          'Tôi đã trả lời đủ cả 3 câu gợi ý trong đề.',
          `Bài có đủ mở bài – thân bài – kết bài đúng kiểu "${meta.label}".`,
          `Bài viết dài khoảng ${t.wordTargetLabel || '60–80 từ'}.`,
          'Tôi đã dùng đúng ngữ pháp và từ vựng của Unit này.',
        ];
        checkItems.forEach((label,i)=>{
          const li = document.createElement('li');
          const cb = document.createElement('input'); cb.type='checkbox';
          cb.addEventListener('click', ()=> li.style.opacity = cb.checked ? '.55' : '1');
          li.appendChild(cb); li.appendChild(document.createTextNode(label));
          checklist.appendChild(li);
        });
        panel.appendChild(checklist);

        const revealBtn = el('button','btn ghost small','💡 Xem bài mẫu (10 điểm)');
        revealBtn.type='button';
        const sampleBox = el('div','wt7-sample-reveal');
        if (t.sample){
          const fallbackNote = t.sample.isExactMatch ? '' : `<div class="wt7-sample-fallback-note">⚠️ Đây là bài mẫu cho thể loại "${meta.label}" (ở một đề khác) để bạn tham khảo cách viết — không phải bài mẫu đúng y chang đề này.</div>`;
          sampleBox.innerHTML = `${fallbackNote}<div class="wt7-sample-text">${t.sample.text}</div><div class="wt7-sample-notes">${t.sample.notes}</div>`;
        }
        revealBtn.addEventListener('click', ()=> sampleBox.classList.toggle('show'));
        panel.appendChild(revealBtn);
        panel.appendChild(sampleBox);

        const navRow = el('div','wt7-nav-row');
        const backBtn = el('button','btn ghost','◀ Sửa lại bài viết');
        backBtn.type='button';
        backBtn.addEventListener('click', ()=> { lsSet(taskStepKey(t), '2'); renderPanel(); });
        const doneBtn = el('button','btn success', isDone(t) ? '✓ Đã hoàn thành' : '✅ Hoàn thành đề này');
        doneBtn.type='button';
        if (isDone(t)) doneBtn.disabled = true;
        doneBtn.addEventListener('click', ()=>{
          lsSet(taskDoneKey(t), '1');
          doneBtn.disabled = true; doneBtn.textContent = '✓ Đã hoàn thành';
          markOverallDone();
          renderTaskCards();
        });
        navRow.appendChild(backBtn); navRow.appendChild(doneBtn);
        panel.appendChild(navRow);
      }
    }

    renderTaskCards();
    renderPanel();
  }
  window.lcRenderWritingTask7Set = renderWritingTask7Set;
})();
