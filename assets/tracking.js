/* Language Cafe - student profile + teacher tracking sync (Google Sheet via Apps Script) */
(function(){
  // Configured in assets/tracking-config.js (loaded before this file) - edit that one file only.
  const SHEET_API_URL = window.LC_SHEET_API_URL || '';

  const ID_KEY = 'lc_student_id';
  const NAME_KEY = 'lc_student_name';
  const CLASS_KEY = 'lc_student_class';

  function lsGet(k, fb){ try { const v = localStorage.getItem(k); return v===null ? fb : v; } catch(e){ return fb; } }
  function lsSet(k, v){ try { localStorage.setItem(k, v); } catch(e){} }

  function getStudentId(){
    let id = lsGet(ID_KEY, null);
    if (!id) {
      id = 's_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
      lsSet(ID_KEY, id);
    }
    return id;
  }

  function getProfile(){
    return { name: lsGet(NAME_KEY, ''), className: lsGet(CLASS_KEY, '') };
  }
  function hasProfile(){
    const p = getProfile();
    return !!(p.name.trim() && p.className.trim());
  }
  function saveProfile(name, className){
    lsSet(NAME_KEY, name.trim());
    lsSet(CLASS_KEY, className.trim());
  }

  /* ---------------- progress summary (reads the same keys exercises.js writes) ---------------- */
  function buildProgressSummary(){
    let totalXP = parseInt(lsGet('lc_xp_v1', '0'), 10) || 0;
    const gameXP = parseInt(lsGet('lc_game_xp_v1', '0'), 10) || 0;
    if (gameXP && !lsGet('lc_xp_v1', null)) totalXP = gameXP; // xp_v1 already includes game xp once synced once; fallback only
    let completedUnits = [];
    try { completedUnits = JSON.parse(lsGet('lc_progress_v1', '[]')) || []; } catch(e){}
    const parts = [];
    for (let u=1; u<=12; u++){
      let sections = [];
      try { sections = JSON.parse(lsGet(`lc_unit_u${String(u).padStart(2,'0')}_sections`, '[]')) || []; } catch(e){}
      if (completedUnits.includes(u)) parts.push(`U${u}:✓`);
      else if (sections.length) parts.push(`U${u}:${sections.length}/5`);
    }
    return {
      xp: totalXP,
      unitsCompleted: completedUnits.length,
      progressSummary: parts.join(' ') || '(chưa bắt đầu)'
    };
  }

  function syncNow(eventType, detail){
    if (!hasProfile()) return;
    if (!SHEET_API_URL || SHEET_API_URL.indexOf('PASTE_') === 0) return; // not configured yet
    const profile = getProfile();
    const summary = buildProgressSummary();
    const payload = {
      studentId: getStudentId(),
      name: profile.name,
      className: profile.className,
      xp: summary.xp,
      unitsCompleted: summary.unitsCompleted,
      progressSummary: summary.progressSummary,
      eventType: eventType || 'sync',
      detail: detail || ''
    };
    fetch(SHEET_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // avoids CORS preflight against Apps Script
      body: JSON.stringify(payload)
    }).catch(()=>{ /* offline or endpoint not ready yet - fail silently, local progress is unaffected */ });
  }
  window.lcSyncProgress = syncNow;
  window.lcGetStudentProfile = getProfile;

  /* ---------------- profile chip + modal UI ---------------- */
  function injectStyles(){
    const css = `
      #lc-profile-chip{position:fixed;left:16px;bottom:16px;z-index:79;background:#fff;border:2px solid var(--blue-300,#8fd0ff);
        border-radius:999px;padding:8px 16px;font-weight:800;font-size:.82rem;color:var(--blue-900,#0e3a7d);
        box-shadow:0 10px 25px rgba(14,58,125,.12);cursor:pointer;font-family:'Nunito',sans-serif;display:flex;align-items:center;gap:6px;}
      #lc-profile-chip:hover{border-color:var(--blue-700,#1a5bb0);}
      #lc-profile-overlay{position:fixed;inset:0;background:rgba(10,30,60,.45);z-index:200;display:flex;align-items:center;justify-content:center;padding:20px;}
      #lc-profile-modal{background:#fff;border-radius:24px;padding:28px 26px;max-width:340px;width:100%;
        max-height:90vh;overflow-y:auto;box-shadow:0 20px 50px rgba(0,0,0,.25);font-family:'Nunito',sans-serif;}
      #lc-profile-modal h3{margin:0 0 6px;color:var(--blue-900,#0e3a7d);font-family:'Baloo 2',sans-serif;font-size:1.3rem;}
      #lc-profile-modal p{margin:0 0 16px;color:#4a6484;font-size:.88rem;font-weight:600;}
      #lc-profile-modal label{display:block;font-weight:800;font-size:.85rem;color:var(--blue-900,#0e3a7d);margin:12px 0 6px;}
      #lc-profile-modal input{width:100%;border:2px solid var(--blue-300,#8fd0ff);border-radius:12px;padding:10px 14px;
        font-size:.95rem;font-family:inherit;color:var(--navy,#0b2f6b);}
      #lc-profile-modal input:focus{outline:none;border-color:var(--blue-700,#1a5bb0);}
      #lc-profile-modal .lc-pm-btn{margin-top:20px;width:100%;background:var(--blue-900,#0e3a7d);color:#fff;border:none;
        padding:12px;border-radius:999px;font-weight:800;font-size:1rem;cursor:pointer;font-family:'Baloo 2',sans-serif;}
      #lc-profile-modal .lc-pm-btn:hover{background:var(--blue-700,#1a5bb0);}
      #lc-profile-modal .lc-pm-err{color:#ef6a6a;font-size:.8rem;font-weight:700;margin-top:8px;display:none;}
      #lc-profile-modal .lc-pm-guide{list-style:none;margin:0 0 16px;background:#fff3e0;border:2px solid #ffce54;
        border-radius:14px;padding:12px 14px;}
      #lc-profile-modal .lc-pm-guide li{font-size:.8rem;font-weight:600;color:#5c4300;line-height:1.5;margin-bottom:8px;}
      #lc-profile-modal .lc-pm-guide li:last-child{margin-bottom:0;}
      #lc-profile-modal .lc-pm-guide b{color:#7a5a00;}
    `;
    const style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);
  }

  function renderChip(){
    let chip = document.getElementById('lc-profile-chip');
    if (!chip) {
      chip = document.createElement('div');
      chip.id = 'lc-profile-chip';
      document.body.appendChild(chip);
      chip.addEventListener('click', ()=> openModal(false));
    }
    const p = getProfile();
    chip.innerHTML = hasProfile()
      ? `🙋 ${p.name} · Lớp ${p.className} ✏️`
      : `🙋 Nhập tên của bạn`;
  }

  function openModal(forceFirstTime){
    if (document.getElementById('lc-profile-overlay')) return;
    const p = getProfile();
    const overlay = document.createElement('div');
    overlay.id = 'lc-profile-overlay';
    overlay.innerHTML = `
      <div id="lc-profile-modal">
        <h3>👋 Xin chào!</h3>
        <p>Trước khi bắt đầu học, hãy nhập đầy đủ, chính xác họ tên và lớp của bạn nhé:</p>
        <ul class="lc-pm-guide">
          <li>📋 Thông tin này dùng để <b>tính điểm quá trình học phần Tiếng Anh 1</b>, nên hãy ghi đúng như trong danh sách lớp (không viết tắt).</li>
          <li>📱 Tiến độ học của bạn (bài đã làm, điểm XP...) được lưu trên <b>chính thiết bị bạn đang dùng</b> — hãy luôn học bằng một điện thoại/máy tính quen thuộc để không bị mất tiến độ đã lưu.</li>
        </ul>
        <label>Họ và tên</label>
        <input type="text" id="lc-pm-name" placeholder="Nguyễn Văn A" value="${p.name.replace(/"/g,'&quot;')}">
        <label>Lớp</label>
        <input type="text" id="lc-pm-class" placeholder="VD: K65-CNTT1" value="${p.className.replace(/"/g,'&quot;')}">
        <div class="lc-pm-err" id="lc-pm-err">Vui lòng nhập đủ cả họ tên và lớp nhé!</div>
        <button class="lc-pm-btn" id="lc-pm-save" type="button">💾 Lưu lại</button>
      </div>`;
    document.body.appendChild(overlay);
    if (!forceFirstTime) {
      overlay.addEventListener('click', (e)=>{ if (e.target === overlay) overlay.remove(); });
    }
    document.getElementById('lc-pm-save').addEventListener('click', ()=>{
      const name = document.getElementById('lc-pm-name').value;
      const className = document.getElementById('lc-pm-class').value;
      if (!name.trim() || !className.trim()) {
        document.getElementById('lc-pm-err').style.display = 'block';
        return;
      }
      saveProfile(name, className);
      overlay.remove();
      renderChip();
      syncNow('profile_saved', 'Cập nhật hồ sơ học sinh');
      if (window.bearSay) window.bearSay('Đã lưu tên của bạn rồi! 🎉', 'happy');
    });
  }

  function init(){
    injectStyles();
    renderChip();
    if (!hasProfile()) openModal(true);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
