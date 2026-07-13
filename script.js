/* ================================================================
   班级积分乐园 — 完整应用逻辑
   ================================================================ */
(function () {
  'use strict';

  // ==================== 1. 常量与配置 ====================
  const LS_KEYS = {
    CONFIG: 'classgame_config',
    STUDENTS: 'classgame_students',
    PERMANENT_ITEMS: 'classgame_permanent_items',
    LIMITED_ITEMS: 'classgame_limited_items',
    EXCHANGE_RECORDS: 'classgame_exchange_records',
    CURRENT_STUDENT_ID: 'classgame_current_student_id',
  };

  const DEFAULT_PASSWORD = 'Ft2001825';
  const DEFAULT_CONFIG = {
    teacherPassword: DEFAULT_PASSWORD,
    limitedShopName: '限时商城',
    version: 3,
    lastBackupDate: null,
  };

  function generateRandomPin() {
    return String(Math.floor(1000 + Math.random() * 9000));
  }

  function processImageFile(file, callback) {
    if (!file || !file.type.startsWith('image/')) {
      showToast('请选择图片文件', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = function (e) {
      const img = new Image();
      img.onload = function () {
        const maxSize = 200;
        let w = img.width, h = img.height;
        if (w > maxSize || h > maxSize) {
          const ratio = Math.min(maxSize / w, maxSize / h);
          w = Math.round(w * ratio);
          h = Math.round(h * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
        callback(dataUrl);
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  const EMOJI_PALETTE = [
    '🎁', '🎫', '🍬', '📚', '🎨', '⭐', '🏆', '🎯', '💎', '🌸',
    '🍕', '🎵', '🎮', '🧸', '🎪', '🍭', '🎈', '🖍️', '📖', '🎬',
    '🍩', '🎲', '🧩', '🪁', '🎀', '🍫', '🧃', '📎', '✏️', '📐',
  ];

  const STUDENT_AVATARS = [
    '🧑‍🎓', '👧', '👦', '🧒', '👩', '👨', '🙋', '🙋‍♀️', '🙋‍♂️',
    '🌟', '🐱', '🐶', '🐰', '🐼', '🦊', '🐨', '🐯', '🐸',
  ];

  const ANIMAL_AVATARS = [
    '🐱', '🐶', '🐰', '🐼', '🦊', '🐨', '🐯', '🐸',
    '🐻', '🦁', '🐮', '🐷', '🐭', '🐹', '🦄', '🐥',
    '🦜', '🐢', '🐬', '🦖', '🐙', '🦋', '🐝', '🦉',
  ];

  // ==================== 2. 工具函数 ====================
  function generateId(prefix) {
    return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  function formatDate(isoString) {
    if (!isoString) return '—';
    const d = new Date(isoString);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const h = String(d.getHours()).padStart(2, '0');
    const min = String(d.getMinutes()).padStart(2, '0');
    return `${y}年${m}月${day}日 ${h}:${min}`;
  }

  function formatDateShort(isoString) {
    if (!isoString) return '—';
    const d = new Date(isoString);
    return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  function getCountdown(startDate, endDate) {
    const now = new Date();
    const start = new Date(startDate);
    const end = new Date(endDate);

    if (now < start) {
      const diff = start - now;
      return {
        isNotStarted: true,
        isExpired: false,
        totalSeconds: Math.floor(diff / 1000),
        days: Math.floor(diff / 86400000),
        hours: Math.floor((diff % 86400000) / 3600000),
        minutes: Math.floor((diff % 3600000) / 60000),
        seconds: Math.floor((diff % 60000) / 1000),
      };
    }

    if (now > end) {
      return { isNotStarted: false, isExpired: true, totalSeconds: 0, days: 0, hours: 0, minutes: 0, seconds: 0 };
    }

    const diff = end - now;
    return {
      isNotStarted: false,
      isExpired: false,
      totalSeconds: Math.floor(diff / 1000),
      days: Math.floor(diff / 86400000),
      hours: Math.floor((diff % 86400000) / 3600000),
      minutes: Math.floor((diff % 3600000) / 60000),
      seconds: Math.floor((diff % 60000) / 1000),
    };
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function showToast(message, type) {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 2500);
  }

  function showModal(modalId) {
    document.getElementById(modalId).classList.remove('hidden');
  }

  function hideModal(modalId) {
    document.getElementById(modalId).classList.add('hidden');
  }

  function hideAllModals() {
    document.querySelectorAll('.modal-overlay').forEach(m => m.classList.add('hidden'));
  }

  function showConfetti() {
    const container = document.createElement('div');
    container.className = 'confetti-container';
    const pieces = ['🎉', '🎊', '✨', '💫', '🌟', '🎀', '💖', '🎈'];
    for (let i = 0; i < 20; i++) {
      const piece = document.createElement('span');
      piece.className = 'confetti-piece';
      piece.textContent = pieces[Math.floor(Math.random() * pieces.length)];
      piece.style.setProperty('--cx', (Math.random() - 0.5) * 300 + 'px');
      piece.style.setProperty('--cy', (Math.random() - 0.5) * 300 - 100 + 'px');
      piece.style.setProperty('--cr', (Math.random() - 0.5) * 720 + 'deg');
      piece.style.animationDelay = Math.random() * 0.3 + 's';
      container.appendChild(piece);
    }
    document.body.appendChild(container);
    setTimeout(() => {
      if (container.parentNode) container.parentNode.removeChild(container);
    }, 1500);
  }

  // ==================== 3. 数据层 ====================
  const GH_TOKEN = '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';
  const GH_API = 'https://api.github.com/repos/gaogao8883/classgame/contents/data.json';
  let cloudPollTimer = null;
  let cloudSha = null;

  var lastSyncOk = false;
  function setSyncStatus(ok) {
    lastSyncOk = ok;
    var el = document.getElementById('sync-status');
    if (!el) return;
    if (ok) {
      el.className = 'sync-ok';
      document.getElementById('sync-dot').textContent = '🟢';
      document.getElementById('sync-text').textContent = '已同步';
    } else {
      el.className = 'sync-err';
      document.getElementById('sync-dot').textContent = '🔴';
      document.getElementById('sync-text').textContent = '未连接';
    }
  }

  async function syncToCloud() {
    try {
      var payload = {
        config: state.config,
        students: state.students,
        permanentItems: state.permanentItems,
        limitedItems: state.limitedItems,
        exchangeRecords: state.exchangeRecords,
        _ts: Date.now()
      };
      var body = {
        message: 'update data',
        content: btoa(unescape(encodeURIComponent(JSON.stringify(payload))))
      };
      if (cloudSha) body.sha = cloudSha;
      var res = await fetch(GH_API, {
        method: 'PUT',
        headers: {
          'Authorization': 'token ' + GH_TOKEN,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
      });
      if (res.ok) {
        var result = await res.json();
        cloudSha = result.content ? result.content.sha : cloudSha;
        setSyncStatus(true);
      } else {
        console.log('GH PUT failed:', res.status);
        setSyncStatus(false);
      }
    } catch (e) {
      console.log('GH PUT error:', e.message);
      setSyncStatus(false);
    }
  }

  async function loadFromCloud() {
    try {
      var res = await fetch(GH_API + '?t=' + Date.now(), {
        headers: { 'Authorization': 'token ' + GH_TOKEN }
      });
      if (!res.ok) { console.log('GH GET failed:', res.status); return null; }
      var file = await res.json();
      cloudSha = file.sha;
      var content = file.content;
      // GitHub API returns base64
      var json = decodeURIComponent(escape(atob(content.replace(/\s/g, ''))));
      var data = JSON.parse(json);
      setSyncStatus(true);
      if (data && data.config) {
        return {
          config: data.config,
          students: data.students || [],
          permanentItems: data.permanentItems || [],
          limitedItems: data.limitedItems || [],
          exchangeRecords: data.exchangeRecords || [],
          _ts: data._ts || 0
        };
      }
    } catch (e) {
      console.log('GH GET error:', e.message);
      setSyncStatus(false);
    }
    return null;
  }

  async function pollCloud() {
    try {
      var res = await fetch(GH_API + '?t=' + Date.now(), {
        headers: { 'Authorization': 'token ' + GH_TOKEN }
      });
      if (!res.ok) { setSyncStatus(false); return; }
      var file = await res.json();
      if (file.sha !== cloudSha) {
        var content = file.content;
        var json = decodeURIComponent(escape(atob(content.replace(/\s/g, ''))));
        var data = JSON.parse(json);
        if (data && data.config && data._ts) {
          var storedTs = loadFromLS('classgame_last_cloud', 0);
          if (data._ts > storedTs) {
            state.config = { ...DEFAULT_CONFIG, ...data.config };
            state.students = data.students || [];
            state.permanentItems = data.permanentItems || [];
            state.limitedItems = data.limitedItems || [];
            state.exchangeRecords = data.exchangeRecords || [];
            cloudSha = file.sha;
            saveToLS('classgame_last_cloud', data._ts);
            saveAllDataLocal();
            setSyncStatus(true);
            if (state.currentScreen === 'teacher' || state.currentScreen === 'student' || state.currentScreen === 'student-select') {
              renderCurrentScreen();
            }
          }
        }
      } else {
        setSyncStatus(true);
      }
    } catch (e) { setSyncStatus(false); }
  }

  function loadFromLS(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return fallback;
      return JSON.parse(raw);
    } catch (e) {
      console.warn('localStorage read error:', key, e);
      return fallback;
    }
  }

  function saveToLS(key, data) {
    try {
      if (data === null || data === undefined) {
        localStorage.removeItem(key);
      } else {
        localStorage.setItem(key, JSON.stringify(data));
      }
    } catch (e) {
      console.error('localStorage write error:', key, e);
      showToast('💾 存储空间不足！请导出数据后清理旧记录', 'error');
    }
  }

  function loadAllData() {
    return {
      config: loadFromLS(LS_KEYS.CONFIG, null),
      students: loadFromLS(LS_KEYS.STUDENTS, []),
      permanentItems: loadFromLS(LS_KEYS.PERMANENT_ITEMS, []),
      limitedItems: loadFromLS(LS_KEYS.LIMITED_ITEMS, []),
      exchangeRecords: loadFromLS(LS_KEYS.EXCHANGE_RECORDS, []),
      currentStudentId: loadFromLS(LS_KEYS.CURRENT_STUDENT_ID, null),
    };
  }

  function saveAllData() {
    saveToLS(LS_KEYS.CONFIG, state.config);
    saveToLS(LS_KEYS.STUDENTS, state.students);
    saveToLS(LS_KEYS.PERMANENT_ITEMS, state.permanentItems);
    saveToLS(LS_KEYS.LIMITED_ITEMS, state.limitedItems);
    saveToLS(LS_KEYS.EXCHANGE_RECORDS, state.exchangeRecords);
    if (state.currentStudentId) {
      saveToLS(LS_KEYS.CURRENT_STUDENT_ID, state.currentStudentId);
    } else {
      localStorage.removeItem(LS_KEYS.CURRENT_STUDENT_ID);
    }
    // 后台同步到云端
    syncToCloud();
  }

  function saveAllDataLocal() {
    saveToLS(LS_KEYS.CONFIG, state.config);
    saveToLS(LS_KEYS.STUDENTS, state.students);
    saveToLS(LS_KEYS.PERMANENT_ITEMS, state.permanentItems);
    saveToLS(LS_KEYS.LIMITED_ITEMS, state.limitedItems);
    saveToLS(LS_KEYS.EXCHANGE_RECORDS, state.exchangeRecords);
  }

  function seedDefaultData() {
    state.config = { ...DEFAULT_CONFIG };
    state.students = [];
    state.permanentItems = [
      { id: generateId('psi_'), name: '免作业卡', cost: 10, icon: '📝', stock: -1, imageUrl: null, enabled: true, createdAt: new Date().toISOString() },
      { id: generateId('psi_'), name: '选座位卡', cost: 20, icon: '💺', stock: -1, imageUrl: null, enabled: true, createdAt: new Date().toISOString() },
      { id: generateId('psi_'), name: '小零食', cost: 5, icon: '🍬', stock: -1, imageUrl: null, enabled: true, createdAt: new Date().toISOString() },
      { id: generateId('psi_'), name: '文具礼包', cost: 15, icon: '✏️', stock: 10, imageUrl: null, enabled: true, createdAt: new Date().toISOString() },
      { id: generateId('psi_'), name: '课外书一本', cost: 30, icon: '📚', stock: 5, imageUrl: null, enabled: true, createdAt: new Date().toISOString() },
    ];
    state.limitedItems = [];
    state.exchangeRecords = [];
    state.currentStudentId = null;
    saveAllData();
  }

  // 实体 CRUD helper
  function getById(arr, id) {
    return arr.find(item => item.id === id);
  }

  function upsert(arr, item) {
    const idx = arr.findIndex(existing => existing.id === item.id);
    if (idx >= 0) {
      arr[idx] = item;
    } else {
      arr.push(item);
    }
    return arr;
  }

  function removeById(arr, id) {
    return arr.filter(item => item.id !== id);
  }

  // ==================== 4. 状态管理 ====================
  const state = {
    config: null,
    students: [],
    permanentItems: [],
    limitedItems: [],
    exchangeRecords: [],
    currentStudentId: null,
    currentScreen: 'mode-select',
    teacherActiveTab: 'teacher-students',
    studentActiveTab: 'student-permanent',
    editingItem: null,
    editingItemType: null,
    pendingImageUrl: null, // 临时存储待上传的图片 data URL
    studentSearchQuery: '',
    teacherStudentSearch: '',
    historyFilterStudent: '',
    historyFilterPool: 'all',
    countdownIntervalId: null,
    pendingGenericAction: null,
  };

  function navigateTo(screen) {
    // 清理倒计时
    if (state.countdownIntervalId) {
      clearInterval(state.countdownIntervalId);
      state.countdownIntervalId = null;
    }

    state.currentScreen = screen;
    hideAllModals();

    // 显示/隐藏屏幕
    document.querySelectorAll('.screen').forEach(s => s.classList.add('hidden'));
    const target = document.getElementById('screen-' + screen);
    if (target) target.classList.remove('hidden');

    renderCurrentScreen();
  }

  function switchTeacherTab(tab) {
    state.teacherActiveTab = tab;
    // 更新标签按钮
    document.querySelectorAll('#screen-teacher .tab-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tab);
    });
    renderTeacherTabContent();
  }

  function switchStudentTab(tab) {
    state.studentActiveTab = tab;
    document.querySelectorAll('#screen-student .tab-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tab);
    });
    renderStudentTabContent();
  }

  function mutateAndSave(mutatorFn) {
    mutatorFn();
    saveAllData();
    renderCurrentScreen();
  }

  // ==================== 5. UI 渲染 ====================
  function renderCurrentScreen() {
    switch (state.currentScreen) {
      case 'mode-select':
        // nothing extra
        break;
      case 'teacher-login':
        document.getElementById('teacher-password').value = '';
        document.getElementById('login-error').textContent = '';
        break;
      case 'teacher':
        renderTeacherDashboard();
        break;
      case 'student-select':
        renderStudentSelection();
        break;
      case 'student':
        renderStudentDashboard();
        break;
    }
  }

  // ---- 老师面板 ----
  function renderTeacherDashboard() {
    // 重置标签 + 更新限时商城动态名称
    document.querySelectorAll('#screen-teacher .tab-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === state.teacherActiveTab);
      if (btn.dataset.tab === 'teacher-limited') {
        btn.textContent = '⏰ ' + (state.config.limitedShopName || '限时商城');
      }
    });
    renderTeacherTabContent();
  }

  function renderTeacherTabContent() {
    const container = document.getElementById('teacher-tab-content');
    switch (state.teacherActiveTab) {
      case 'teacher-students': renderTeacherStudentsTab(container); break;
      case 'teacher-permanent': renderTeacherPermanentTab(container); break;
      case 'teacher-limited': renderTeacherLimitedTab(container); break;
      case 'teacher-history': renderTeacherHistoryTab(container); break;
    }
  }

  function renderTeacherStudentsTab(container) {
    const searchQuery = state.teacherStudentSearch || '';
    const filtered = state.students.filter(s =>
      s.name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    let html = '<div class="teacher-section">';
    html += '<div class="section-header">';
    html += '<h3>👥 学生列表 (' + state.students.length + '人)</h3>';
    html += '<div style="display:flex;gap:0.5rem;align-items:center;">';
    html += '<input type="text" class="input-field input-field-sm" id="teacher-student-search" placeholder="搜索学生…" value="' + escapeHtml(searchQuery) + '">';
    html += '</div>';
    html += '</div>';

    // 添加学生表单
    html += '<div class="form-inline" style="margin-bottom:1rem;">';
    html += '<input type="text" class="input-field" id="new-student-name" placeholder="输入学生姓名" maxlength="20">';
    html += '<input type="text" class="input-field input-field-sm" id="new-student-password" placeholder="密码(可选)" maxlength="10" style="width:110px;">';
    html += '<button class="btn btn-primary btn-sm" data-action="add-student">➕ 添加学生</button>';
    html += '<button class="btn btn-outline btn-sm" data-action="batch-add-students">📋 批量添加</button>';
    html += '</div>';

    // 批量添加区域
    html += '<div class="hidden" id="batch-add-area" style="margin-bottom:1rem;">';
    html += '<textarea id="batch-student-names" class="input-field" style="width:100%;min-height:80px;border-radius:12px;padding:10px;" placeholder="每行一个学生姓名"></textarea>';
    html += '<div style="margin-top:0.5rem;display:flex;gap:0.5rem;">';
    html += '<button class="btn btn-primary btn-sm" data-action="batch-add-confirm">✅ 确认批量添加</button>';
    html += '<button class="btn btn-outline btn-sm" data-action="batch-add-cancel">取消</button>';
    html += '</div></div>';

    // 学生列表
    if (filtered.length === 0) {
      html += '<div class="empty-state">';
      html += '<span class="empty-icon">🏫</span>';
      html += '<p>' + (state.students.length === 0 ? '还没有添加学生哦~' : '没有匹配的学生') + '</p>';
      html += '</div>';
    } else {
      html += '<div class="teacher-student-list">';
      filtered.forEach(student => {
        const avatar = getStudentAvatar(student);
        html += '<div class="student-row" data-student-id="' + student.id + '">';
        html += '<div class="student-row-info">';
        html += '<span style="font-size:1.4rem;">' + avatar + '</span>';
        html += '<span class="student-row-name">' + escapeHtml(student.name) + '</span>';
        // 密码显示
        const hasPw = student.password && student.password.length > 0;
        html += '<span class="student-pw-area" data-student-id="' + student.id + '">';
        html += '🔑 <span class="pw-text" data-pw-real="' + escapeHtml(student.password || '') + '">';
        html += hasPw ? '••••' : '<span style="color:var(--color-text-lighter);">无密码</span>';
        html += '</span>';
        html += '<button class="btn-xs pw-toggle" data-action="toggle-password" data-student-id="' + student.id + '" title="查看密码">👁️</button>';
        html += '<button class="btn-xs pw-edit" data-action="edit-password" data-student-id="' + student.id + '" title="修改密码">✏️</button>';
        html += '</span>';
        html += '</div>';
        html += '<div style="display:flex;align-items:center;gap:0.6rem;">';
        html += '<span class="student-row-points">🪙 ' + student.points + '</span>';
        html += '<div class="student-row-actions point-adjust-group" data-student-id="' + student.id + '">';
        html += '<button class="btn-point-adjust btn-point-minus" data-action="adjust-points" data-delta="-1" data-student-id="' + student.id + '">−</button>';
        html += '<input type="number" class="point-adjust-input hidden" id="adjust-input-' + student.id + '" value="1" min="1" max="999">';
        html += '<button class="point-adjust-confirm hidden" data-action="confirm-adjust" data-student-id="' + student.id + '">✓</button>';
        html += '<button class="btn-point-adjust btn-point-plus" data-action="adjust-points" data-delta="1" data-student-id="' + student.id + '">+</button>';
        html += '</div>';
        html += '<button class="btn-delete-student" data-action="delete-student" data-student-id="' + student.id + '" title="删除">🗑️</button>';
        html += '</div>';
        html += '</div>';
      });
      html += '</div>';
    }

    html += '</div>';
    container.innerHTML = html;
  }

  function renderTeacherPermanentTab(container) {
    const items = state.permanentItems.filter(i => i.enabled);
    let html = '<div class="teacher-section">';
    html += '<div class="section-header">';
    html += '<h3>🏪 常驻商城物品 (' + items.length + '件)</h3>';
    html += '<button class="btn btn-primary btn-sm" data-action="show-add-permanent-form">➕ 添加物品</button>';
    html += '</div>';

    // 添加/编辑表单
    if (state.editingItemType === 'permanent') {
      html += renderItemForm('permanent', state.editingItem);
    }

    // 物品列表
    if (items.length === 0) {
      html += '<div class="empty-state"><span class="empty-icon">📦</span><p>常驻商城还没有物品，点击上方按钮添加吧~</p></div>';
    } else {
      html += '<div class="item-grid">';
      items.forEach(item => {
        html += renderItemCardTeacher(item, 'permanent');
      });
      html += '</div>';
    }

    html += '</div>';
    container.innerHTML = html;
  }

  function renderTeacherLimitedTab(container) {
    const items = state.limitedItems.filter(i => i.enabled);
    let html = '<div class="teacher-section">';
    html += '<div class="section-header">';
    html += '<h3>⏰ ' + (state.config.limitedShopName || '限时商城') + ' 物品 (' + items.length + '件)</h3>';
    html += '<button class="btn btn-primary btn-sm" data-action="show-add-limited-form">➕ 添加限时物品</button>';
    html += '</div>';

    // 商城名称编辑器
    html += '<div class="shop-name-editor">';
    html += '<label>📝 商城名称：</label>';
    html += '<input type="text" class="input-field" id="limited-shop-name-input" value="' + escapeHtml(state.config.limitedShopName || '限时商城') + '" placeholder="如：儿童节限时商城" maxlength="20">';
    html += '<button class="btn btn-primary btn-sm" data-action="save-limited-shop-name">💾 保存名称</button>';
    html += '</div>';

    if (state.editingItemType === 'limited') {
      html += renderItemForm('limited', state.editingItem);
    }

    if (items.length === 0) {
      html += '<div class="empty-state"><span class="empty-icon">⏳</span><p>' + (state.config.limitedShopName || '限时商城') + '还没有物品，点击上方按钮添加吧~</p></div>';
    } else {
      html += '<div class="item-grid">';
      items.forEach(item => {
        html += renderItemCardTeacher(item, 'limited');
      });
      html += '</div>';
    }

    html += '</div>';
    container.innerHTML = html;
  }

  function renderItemForm(poolType, editItem) {
    const isEdit = !!editItem;
    const item = editItem || { name: '', cost: 5, icon: '🎁', stock: -1, startDate: '', endDate: '' };
    let html = '<div class="item-form">';
    html += '<h4 style="margin-bottom:0.3rem;">' + (isEdit ? '✏️ 编辑物品' : '✨ 添加新物品') + '</h4>';

    html += '<div class="item-form-row">';
    html += '<div class="form-group"><label>物品名称</label><input type="text" class="input-field" id="item-form-name" value="' + escapeHtml(item.name) + '" placeholder="如：免作业卡" maxlength="30"></div>';
    html += '<div class="form-group"><label>所需积分</label><input type="number" class="input-field" id="item-form-cost" value="' + item.cost + '" min="1" max="9999" style="width:100px;"></div>';
    html += '<div class="form-group"><label>库存 (-1=无限)</label><input type="number" class="input-field" id="item-form-stock" value="' + item.stock + '" min="-1" max="999" style="width:100px;"></div>';
    html += '</div>';

    if (poolType === 'limited') {
      html += '<div class="item-form-row">';
      html += '<div class="form-group"><label>开始时间</label><input type="datetime-local" class="input-field" id="item-form-start" value="' + (item.startDate ? item.startDate.slice(0, 16) : '') + '"></div>';
      html += '<div class="form-group"><label>结束时间</label><input type="datetime-local" class="input-field" id="item-form-end" value="' + (item.endDate ? item.endDate.slice(0, 16) : '') + '"></div>';
      html += '</div>';
    }

    html += '<div class="form-group"><label>选择图标</label><div class="icon-picker">';
    EMOJI_PALETTE.forEach(emoji => {
      const selected = item.icon === emoji ? ' selected' : '';
      html += '<button class="icon-picker-btn' + selected + '" data-action="pick-icon" data-emoji="' + emoji + '">' + emoji + '</button>';
    });
    html += '</div></div>';

    // 图片上传
    html += '<div class="form-group" style="grid-column:1/-1;">';
    html += '<label>📷 商品图片（可选，会覆盖图标显示）</label>';
    html += '<input type="file" class="input-field" id="item-form-image" accept="image/*" style="border-radius:12px;padding:6px;">';
    html += '<div id="item-form-image-preview" style="margin-top:0.5rem;">';
    if (item.imageUrl) {
      html += '<img src="' + item.imageUrl + '" class="image-preview" alt="预览">';
    }
    html += '</div></div>';

    html += '<div class="form-actions">';
    html += '<button class="btn btn-outline btn-sm" data-action="cancel-item-form">取消</button>';
    html += '<button class="btn btn-primary btn-sm" data-action="save-item" data-pool="' + poolType + '" data-edit-id="' + (isEdit ? item.id : '') + '">' + (isEdit ? '💾 保存' : '✅ 添加') + '</button>';
    html += '</div>';
    html += '</div>';
    return html;
  }

  function renderItemCardTeacher(item, poolType) {
    const isLimited = poolType === 'limited';
    let html = '<div class="item-card">';
    html += renderItemIcon(item);
    html += '<span class="item-name">' + escapeHtml(item.name) + '</span>';
    html += '<span class="item-cost">🪙 ' + item.cost + '</span>';
    html += '<span class="item-stock">' + (item.stock === -1 ? '库存无限' : '剩余 ' + item.stock + ' 件') + '</span>';

    if (isLimited && item.startDate && item.endDate) {
      html += '<div style="font-size:0.75rem;color:var(--color-text-light);text-align:center;">';
      html += formatDateShort(item.startDate) + ' → ' + formatDateShort(item.endDate);
      html += '</div>';
    }

    html += '<div style="display:flex;gap:0.4rem;margin-top:0.3rem;">';
    html += '<button class="btn btn-outline btn-xs" data-action="edit-item" data-item-id="' + item.id + '" data-pool="' + poolType + '">✏️ 编辑</button>';
    html += '<button class="btn btn-outline btn-xs" data-action="disable-item" data-item-id="' + item.id + '" data-pool="' + poolType + '" style="color:var(--color-danger);">🗑️ 下架</button>';
    html += '</div>';
    html += '</div>';
    return html;
  }

  function renderTeacherHistoryTab(container) {
    let records = [...state.exchangeRecords].reverse();

    // 过滤
    if (state.historyFilterStudent) {
      const q = state.historyFilterStudent.toLowerCase();
      records = records.filter(r => r.studentName.toLowerCase().includes(q));
    }
    if (state.historyFilterPool !== 'all') {
      records = records.filter(r => r.poolType === state.historyFilterPool);
    }

    let html = '<div class="teacher-section">';
    html += '<div class="section-header"><h3>📋 兑换记录 (' + state.exchangeRecords.length + '条)</h3></div>';

    html += '<div class="history-filters">';
    html += '<input type="text" class="input-field input-field-sm" id="history-filter-student" placeholder="按学生筛选…" value="' + escapeHtml(state.historyFilterStudent) + '">';
    html += '<select class="input-field input-field-sm" id="history-filter-pool">';
    html += '<option value="all"' + (state.historyFilterPool === 'all' ? ' selected' : '') + '>全部商城</option>';
    html += '<option value="permanent"' + (state.historyFilterPool === 'permanent' ? ' selected' : '') + '>常驻商城</option>';
    html += '<option value="limited"' + (state.historyFilterPool === 'limited' ? ' selected' : '') + '>' + (state.config.limitedShopName || '限时商城') + '</option>';
    html += '</select>';
    html += '<button class="btn btn-outline btn-sm" data-action="clear-history">🗑️ 清空记录</button>';
    html += '</div>';

    if (records.length === 0) {
      html += '<div class="history-empty"><span class="empty-icon">📭</span><p>暂无兑换记录</p></div>';
    } else {
      html += '<div class="history-table"><table>';
      html += '<thead><tr><th>时间</th><th>学生</th><th>物品</th><th>图标</th><th>消耗积分</th><th>商城</th></tr></thead>';
      html += '<tbody>';
      records.forEach(r => {
        html += '<tr>';
        html += '<td>' + formatDate(r.timestamp) + '</td>';
        html += '<td>' + escapeHtml(r.studentName) + '</td>';
        html += '<td>' + escapeHtml(r.itemName) + '</td>';
        html += '<td style="font-size:1.3rem;">' + r.itemIcon + '</td>';
        html += '<td style="font-weight:700;color:var(--color-primary);">🪙 ' + r.itemCost + '</td>';
        html += '<td>' + (r.poolType === 'permanent' ? '🏪 常驻' : '⏰ 限时') + '</td>';
        html += '</tr>';
      });
      html += '</tbody></table></div>';
    }

    html += '</div>';
    container.innerHTML = html;
  }

  // ---- 学生选择 ----
  function renderStudentSelection() {
    const grid = document.getElementById('student-select-grid');
    const emptyMsg = document.getElementById('no-students-msg');
    const q = state.studentSearchQuery.toLowerCase();
    const filtered = state.students.filter(s => s.name.toLowerCase().includes(q));

    if (state.students.length === 0) {
      grid.innerHTML = '';
      emptyMsg.classList.remove('hidden');
    } else if (filtered.length === 0) {
      grid.innerHTML = '<div class="empty-state" style="grid-column:1/-1;"><p>🔍 没有找到匹配的学生</p></div>';
      emptyMsg.classList.add('hidden');
    } else {
      emptyMsg.classList.add('hidden');
      let html = '';
      filtered.forEach(student => {
        const avatar = getStudentAvatar(student);
        html += '<div class="student-card" data-action="select-student" data-student-id="' + student.id + '">';
        html += '<span class="student-icon">' + avatar + '</span>';
        html += '<span class="student-name">' + escapeHtml(student.name) + '</span>';
        html += '<span class="student-points-mini">🪙 ' + student.points + '</span>';
        html += '</div>';
      });
      grid.innerHTML = html;
    }

    document.getElementById('student-search').value = state.studentSearchQuery;
  }

  // ---- 学生面板 ----
  function renderStudentDashboard() {
    const student = getById(state.students, state.currentStudentId);
    if (!student) {
      showToast('学生信息不存在，请重新选择', 'error');
      navigateTo('student-select');
      return;
    }

    const avatar = getStudentAvatar(student);
    document.getElementById('student-avatar-display').textContent = avatar;
    document.getElementById('student-name-display').textContent = student.name;
    document.getElementById('student-points-display').textContent = student.points;

    // 渲染头像选择器网格
    const pickerGrid = document.getElementById('avatar-picker-grid');
    let pickerHtml = '';
    ANIMAL_AVATARS.forEach(function (a) {
      pickerHtml += '<button class="avatar-picker-item' + (student.avatar === a ? ' selected' : '') + '" data-action="select-avatar" data-avatar="' + a + '">' + a + '</button>';
    });
    pickerGrid.innerHTML = pickerHtml;

    // 高亮积分
    const pointsEl = document.getElementById('student-points-display');
    pointsEl.classList.remove('bounce');
    void pointsEl.offsetWidth;
    pointsEl.classList.add('bounce');

    // 标签 + 更新限时商城动态名称
    document.querySelectorAll('#screen-student .tab-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === state.studentActiveTab);
      if (btn.dataset.tab === 'student-limited') {
        btn.textContent = '⏰ ' + (state.config.limitedShopName || '限时商城');
      }
    });

    renderStudentTabContent();

    // 启动倒计时刷新
    if (state.studentActiveTab === 'student-limited') {
      startCountdownInterval();
    }
  }

  function renderStudentTabContent() {
    const container = document.getElementById('student-tab-content');
    switch (state.studentActiveTab) {
      case 'student-permanent': renderStudentPermanentTab(container); break;
      case 'student-limited': renderStudentLimitedTab(container); break;
      case 'student-history': renderStudentHistoryTab(container); break;
    }
  }

  function renderStudentPermanentTab(container) {
    const student = getById(state.students, state.currentStudentId);
    const items = state.permanentItems.filter(i => i.enabled);

    let html = '';
    if (items.length === 0) {
      html = '<div class="empty-state"><span class="empty-icon">📦</span><p>常驻商城还没有物品哦~</p></div>';
    } else {
      html = '<div class="item-grid">';
      items.forEach(item => {
        const canExchange = student.points >= item.cost && (item.stock === -1 || item.stock > 0);
        const isSoldOut = item.stock === 0;
        html += '<div class="item-card' + (isSoldOut ? ' sold-out' : '') + '">';
        html += renderItemIcon(item);
        html += '<span class="item-name">' + escapeHtml(item.name) + '</span>';
        html += '<span class="item-cost">🪙 ' + item.cost + '</span>';
        if (item.stock === -1) {
          html += '<span class="item-stock">库存无限</span>';
        } else if (item.stock <= 5 && item.stock > 0) {
          html += '<span class="item-stock low-stock">仅剩 ' + item.stock + ' 件！</span>';
        } else if (item.stock === 0) {
          html += '<span class="item-stock" style="color:var(--color-danger);">已售罄</span>';
        } else {
          html += '<span class="item-stock">剩余 ' + item.stock + ' 件</span>';
        }
        if (isSoldOut) {
          html += '<span class="item-badge badge-sold-out">售罄</span>';
        }
        html += '<button class="btn-exchange" data-action="open-exchange-modal" data-item-id="' + item.id + '" data-pool="permanent"' + (canExchange ? '' : ' disabled') + '>';
        html += canExchange ? '兑换 🎁' : (student.points < item.cost ? '积分不足' : '已售罄');
        html += '</button>';
        html += '</div>';
      });
      html += '</div>';
    }
    container.innerHTML = html;
  }

  function renderStudentLimitedTab(container) {
    const student = getById(state.students, state.currentStudentId);
    const items = state.limitedItems.filter(i => i.enabled);
    const now = new Date();

    let html = '<div class="limited-shop-section">';
    html += '<div class="limited-shop-banner">';
    html += '<span class="banner-icon">✨</span>';
    html += '<span class="banner-text">' + (state.config.limitedShopName || '限时商城') + '</span>';
    html += '<span class="banner-icon">✨</span>';
    html += '</div>';
    if (items.length === 0) {
      html += '<div class="empty-state"><span class="empty-icon">⏳</span><p>当前没有限时物品~</p></div>';
    } else {
      html += '<div class="limited-item-grid">';
      items.forEach(item => {
        const cd = getCountdown(item.startDate, item.endDate);
        const isActive = !cd.isNotStarted && !cd.isExpired;
        const canExchange = isActive && student.points >= item.cost && (item.stock === -1 || item.stock > 0);
        const isSoldOut = item.stock === 0;

        html += '<div class="limited-item-card' + (!isActive || isSoldOut ? ' sold-out' : '') + '">';

        // 徽章
        if (isSoldOut) {
          html += '<span class="item-badge badge-sold-out">售罄</span>';
        } else if (cd.isNotStarted) {
          html += '<span class="item-badge badge-upcoming">即将开始</span>';
        } else if (cd.isExpired) {
          html += '<span class="item-badge badge-expired">已结束</span>';
        } else {
          html += '<span class="item-badge badge-limited">限时</span>';
        }

        html += renderItemIcon(item, 'limited');
        html += '<span class="item-name">' + escapeHtml(item.name) + '</span>';
        html += '<span class="item-cost">🪙 ' + item.cost + '</span>';

        // 库存
        if (item.stock === -1) {
          html += '<span class="item-stock">库存无限</span>';
        } else if (item.stock <= 5 && item.stock > 0) {
          html += '<span class="item-stock low-stock">仅剩 ' + item.stock + ' 件！</span>';
        } else if (item.stock === 0) {
          html += '<span class="item-stock" style="color:var(--color-danger);">已售罄</span>';
        } else {
          html += '<span class="item-stock">剩余 ' + item.stock + ' 件</span>';
        }

        // 倒计时/状态
        if (cd.isNotStarted) {
          html += '<div class="countdown" data-countdown-start="' + item.id + '">⏳ 距开始: ' + formatCountdownStr(cd) + '</div>';
        } else if (cd.isExpired) {
          html += '<div class="countdown" style="color:#9CA3AF;background:#F3F4F6;">已结束</div>';
        } else {
          const urgentClass = cd.totalSeconds < 3600 ? ' urgent' : '';
          html += '<div class="countdown' + urgentClass + '" data-countdown-end="' + item.id + '">⏰ ' + formatCountdownStr(cd) + '</div>';
        }

        // 兑换按钮
        let btnText, btnDisabled;
        if (isSoldOut) {
          btnText = '已售罄'; btnDisabled = true;
        } else if (cd.isNotStarted) {
          btnText = '尚未开始'; btnDisabled = true;
        } else if (cd.isExpired) {
          btnText = '已结束'; btnDisabled = true;
        } else if (student.points < item.cost) {
          btnText = '积分不足'; btnDisabled = true;
        } else {
          btnText = '兑换 🎁'; btnDisabled = false;
        }

        html += '<button class="btn-exchange" data-action="open-exchange-modal" data-item-id="' + item.id + '" data-pool="limited"' + (btnDisabled ? ' disabled' : '') + '>';
        html += btnText;
        html += '</button>';
        html += '</div>';
      });
      html += '</div>';
    }
    html += '</div>';
    container.innerHTML = html;
  }

  function formatCountdownStr(cd) {
    if (cd.days > 0) {
      return cd.days + '天 ' + String(cd.hours).padStart(2, '0') + ':' + String(cd.minutes).padStart(2, '0') + ':' + String(cd.seconds).padStart(2, '0');
    }
    return String(cd.hours).padStart(2, '0') + ':' + String(cd.minutes).padStart(2, '0') + ':' + String(cd.seconds).padStart(2, '0');
  }

  function renderStudentHistoryTab(container) {
    const records = state.exchangeRecords
      .filter(r => r.studentId === state.currentStudentId)
      .reverse();

    let html = '';
    if (records.length === 0) {
      html = '<div class="history-empty"><span class="empty-icon">📭</span><p>你还没有兑换过物品哦~</p></div>';
    } else {
      html = '<div class="history-table"><table>';
      html += '<thead><tr><th>时间</th><th>物品</th><th>图标</th><th>消耗积分</th><th>商城</th></tr></thead><tbody>';
      records.forEach(r => {
        html += '<tr>';
        html += '<td>' + formatDate(r.timestamp) + '</td>';
        html += '<td>' + escapeHtml(r.itemName) + '</td>';
        html += '<td style="font-size:1.3rem;">' + r.itemIcon + '</td>';
        html += '<td style="font-weight:700;color:var(--color-primary);">🪙 ' + r.itemCost + '</td>';
        html += '<td>' + (r.poolType === 'permanent' ? '🏪 常驻' : '⏰ 限时') + '</td>';
        html += '</tr>';
      });
      html += '</tbody></table></div>';
    }
    container.innerHTML = html;
  }

  // 辅助：渲染物品图片或图标
  function renderItemIcon(item, cssClass) {
    if (item.imageUrl) {
      return '<img src="' + item.imageUrl + '" class="item-image' + (cssClass ? ' ' + cssClass : '') + '" alt="' + escapeHtml(item.name) + '" loading="lazy">';
    }
    return '<span class="item-icon">' + item.icon + '</span>';
  }

  // 倒计时刷新
  function startCountdownInterval() {
    if (state.countdownIntervalId) clearInterval(state.countdownIntervalId);
    state.countdownIntervalId = setInterval(updateCountdowns, 1000);
  }

  function updateCountdowns() {
    document.querySelectorAll('[data-countdown-end]').forEach(el => {
      const itemId = el.dataset.countdownEnd;
      const item = getById(state.limitedItems, itemId);
      if (!item) return;
      const cd = getCountdown(item.startDate, item.endDate);
      if (cd.isExpired) {
        el.textContent = '已结束';
        el.classList.remove('urgent');
        el.style.color = '#9CA3AF';
        el.style.background = '#F3F4F6';
        // 刷新整个tab
        if (state.currentScreen === 'student' && state.studentActiveTab === 'student-limited') {
          const container = document.getElementById('student-tab-content');
          renderStudentLimitedTab(container);
        }
      } else {
        el.textContent = '⏰ ' + formatCountdownStr(cd);
        if (cd.totalSeconds < 3600) {
          el.classList.add('urgent');
        } else {
          el.classList.remove('urgent');
        }
      }
    });

    document.querySelectorAll('[data-countdown-start]').forEach(el => {
      const itemId = el.dataset.countdownStart;
      const item = getById(state.limitedItems, itemId);
      if (!item) return;
      const cd = getCountdown(item.startDate, item.endDate);
      if (!cd.isNotStarted) {
        if (state.currentScreen === 'student' && state.studentActiveTab === 'student-limited') {
          const container = document.getElementById('student-tab-content');
          renderStudentLimitedTab(container);
        }
      } else {
        el.textContent = '⏳ 距开始: ' + formatCountdownStr(cd);
      }
    });
  }

  function updateCountdownsTeacher() {
    // 可选：老师限时商城页面也显示倒计时
  }

  // ---- 学生密码验证 ----
  function handleStudentSelect(studentId) {
    const student = getById(state.students, studentId);
    if (!student) return;
    // 如果学生没有设置密码，直接进入
    if (!student.password) {
      state.currentStudentId = studentId;
      saveToLS(LS_KEYS.CURRENT_STUDENT_ID, state.currentStudentId);
      navigateTo('student');
      return;
    }
    // 有密码则弹出验证弹窗
    showStudentPinModal(student);
  }

  function showStudentPinModal(student) {
    document.getElementById('pin-student-name').textContent = student.name;
    document.getElementById('pin-student-avatar').textContent =
      getStudentAvatar(student);
    document.getElementById('student-pin-input').value = '';
    document.getElementById('pin-error').textContent = '';
    document.getElementById('student-pin-input').dataset.studentId = student.id;
    showModal('modal-student-pin');
    setTimeout(() => document.getElementById('student-pin-input').focus(), 100);
  }

  function verifyStudentPin() {
    const input = document.getElementById('student-pin-input');
    const studentId = input.dataset.studentId;
    const student = getById(state.students, studentId);
    const errorEl = document.getElementById('pin-error');
    if (!student) { hideAllModals(); return; }
    if (input.value.trim() === student.password) {
      hideAllModals();
      state.currentStudentId = studentId;
      saveToLS(LS_KEYS.CURRENT_STUDENT_ID, state.currentStudentId);
      navigateTo('student');
    } else {
      errorEl.textContent = '❌ 密码错误，请重试';
      input.value = '';
      input.focus();
    }
  }

  function changeStudentPassword() {
    const student = getById(state.students, state.currentStudentId);
    if (!student) return;
    const newPin = prompt('请输入新密码（4-10位，留空则取消密码）：', student.password || '');
    if (newPin === null) return; // 用户取消
    const cleaned = newPin.trim();
    mutateAndSave(() => {
      const s = getById(state.students, student.id);
      if (s) s.password = cleaned || '';
    });
    if (cleaned) {
      showToast('🔑 密码已更新为：' + cleaned, 'success');
    } else {
      showToast('🔑 密码已清除，下次可直接进入', 'info');
    }
  }

  function handleTogglePassword(studentId) {
    const area = document.querySelector('.student-pw-area[data-student-id="' + studentId + '"]');
    if (!area) return;
    const textSpan = area.querySelector('.pw-text');
    const realPw = textSpan.dataset.pwReal;
    if (!realPw) return;
    if (textSpan.textContent === '••••') {
      textSpan.textContent = realPw;
      textSpan.style.color = 'var(--color-primary)';
    } else {
      textSpan.textContent = '••••';
      textSpan.style.color = '';
    }
  }

  function handleSelectAvatar(avatarEmoji) {
    if (!state.currentStudentId) return;
    mutateAndSave(function () {
      const s = getById(state.students, state.currentStudentId);
      if (s) s.avatar = avatarEmoji;
    });
    document.getElementById('avatar-picker-popup').classList.add('hidden');
    showToast('🐾 头像已更新！', 'success');
  }

  function handleEditPassword(studentId) {
    const student = getById(state.students, studentId);
    if (!student) return;
    const newPin = prompt('修改密码（留空则清除密码）：', student.password || '');
    if (newPin === null) return;
    const cleaned = newPin.trim();
    mutateAndSave(() => {
      const s = getById(state.students, studentId);
      if (s) s.password = cleaned || '';
    });
    showToast('🔑 密码已' + (cleaned ? '更新' : '清除'), 'success');
  }

  function saveLimitedShopName() {
    const input = document.getElementById('limited-shop-name-input');
    const name = input.value.trim();
    if (!name) { showToast('请输入商城名称', 'error'); return; }
    mutateAndSave(() => {
      state.config.limitedShopName = name;
    });
    showToast('✅ 商城名称已更新：' + name, 'success');
  }

  // ==================== 6. 事件处理 ====================
  function setupEventDelegation() {
    document.getElementById('app').addEventListener('click', handleGlobalClick);
    document.getElementById('app').addEventListener('submit', handleGlobalSubmit);
    document.getElementById('app').addEventListener('input', handleGlobalInput);
    document.getElementById('app').addEventListener('change', handleGlobalChange);
  }

  function handleGlobalClick(e) {
    const target = e.target.closest('[data-action]');
    if (!target) return;
    const action = target.dataset.action;

    switch (action) {
      // 导航
      case 'enter-teacher-login':
        navigateTo('teacher-login');
        break;
      case 'enter-student-select':
        navigateTo('student-select');
        break;
      case 'back-to-mode-select':
        state.currentStudentId = null;
        saveToLS(LS_KEYS.CURRENT_STUDENT_ID, null);
        navigateTo('mode-select');
        break;
      case 'teacher-logout':
        navigateTo('mode-select');
        break;
      case 'student-logout':
        state.currentStudentId = null;
        saveToLS(LS_KEYS.CURRENT_STUDENT_ID, null);
        navigateTo('student-select');
        break;

      // 老师标签
      case 'switch-teacher-tab':
        switchTeacherTab(target.dataset.tab);
        break;

      // 学生标签
      case 'switch-student-tab':
        switchStudentTab(target.dataset.tab);
        break;

      // 学生选择
      case 'select-student':
        handleStudentSelect(target.dataset.studentId);
        break;

      // 老师 — 学生管理
      case 'add-student':
        addStudent();
        break;
      case 'batch-add-students':
        toggleBatchAdd();
        break;
      case 'batch-add-confirm':
        batchAddStudents();
        break;
      case 'batch-add-cancel':
        document.getElementById('batch-add-area').classList.add('hidden');
        break;
      case 'adjust-points':
        handlePointAdjust(target);
        break;
      case 'confirm-adjust':
        confirmPointAdjust(target.dataset.studentId);
        break;
      case 'delete-student':
        confirmDeleteStudent(target.dataset.studentId);
        break;

      // 物品管理
      case 'show-add-permanent-form':
        state.editingItemType = 'permanent';
        state.editingItem = null;
        state.pendingImageUrl = undefined;
        renderTeacherDashboard();
        break;
      case 'show-add-limited-form':
        state.editingItemType = 'limited';
        state.editingItem = null;
        state.pendingImageUrl = undefined;
        renderTeacherDashboard();
        break;
      case 'cancel-item-form':
        state.editingItemType = null;
        state.editingItem = null;
        state.pendingImageUrl = undefined;
        renderTeacherDashboard();
        break;
      case 'pick-icon':
        handlePickIcon(target);
        break;
      case 'save-item':
        saveItemForm(target.dataset.pool, target.dataset.editId);
        break;
      case 'edit-item':
        editItem(target.dataset.itemId, target.dataset.pool);
        break;
      case 'disable-item':
        confirmDisableItem(target.dataset.itemId, target.dataset.pool);
        break;

      // 历史
      case 'clear-history':
        confirmClearHistory();
        break;

      // 兑换
      case 'open-exchange-modal':
        openExchangeModal(target.dataset.itemId, target.dataset.pool);
        break;

      // 弹窗
      case 'close-modal':
        hideAllModals();
        break;

      // 数据导出导入
      case 'export-data':
        exportData();
        break;
      case 'import-data':
        document.getElementById('import-file-input').click();
        break;

      // 学生密码
      case 'verify-student-pin':
        verifyStudentPin();
        break;
      case 'change-student-password':
        changeStudentPassword();
        break;

      // 头像选择
      case 'open-avatar-picker':
        document.getElementById('avatar-picker-popup').classList.remove('hidden');
        break;
      case 'close-avatar-picker':
        document.getElementById('avatar-picker-popup').classList.add('hidden');
        break;
      case 'select-avatar':
        handleSelectAvatar(target.dataset.avatar);
        break;
      case 'toggle-password':
        handleTogglePassword(target.dataset.studentId);
        break;
      case 'edit-password':
        handleEditPassword(target.dataset.studentId);
        break;

      // 限时商城名称
      case 'save-limited-shop-name':
        saveLimitedShopName();
        break;
    }
  }

  function handleGlobalSubmit(e) {
    e.preventDefault();
    const form = e.target;
    const action = form.dataset.action;

    if (action === 'teacher-login-submit') {
      handleTeacherLogin();
    }
    if (action === 'student-pin-submit') {
      verifyStudentPin();
    }
  }

  function handleGlobalInput(e) {
    if (e.target.id === 'student-search') {
      state.studentSearchQuery = e.target.value;
      renderStudentSelection();
    }
    if (e.target.id === 'teacher-student-search') {
      state.teacherStudentSearch = e.target.value;
      renderTeacherDashboard();
    }
    if (e.target.id === 'history-filter-student') {
      state.historyFilterStudent = e.target.value;
      renderTeacherDashboard();
    }
  }

  function handleGlobalChange(e) {
    if (e.target.id === 'history-filter-pool') {
      state.historyFilterPool = e.target.value;
      renderTeacherDashboard();
    }
    if (e.target.id === 'item-form-image') {
      const file = e.target.files[0];
      if (file) {
        processImageFile(file, function (dataUrl) {
          state.pendingImageUrl = dataUrl;
          const preview = document.getElementById('item-form-image-preview');
          if (preview) {
            preview.innerHTML = '<img src="' + dataUrl + '" class="image-preview" alt="预览">';
          }
        });
      }
    }
  }

  // ---- 老师登录 ----
  function handleTeacherLogin() {
    const input = document.getElementById('teacher-password').value.trim();
    const errorEl = document.getElementById('login-error');
    if (input === state.config.teacherPassword) {
      navigateTo('teacher');
    } else {
      errorEl.textContent = '❌ 密码错误，请重试';
    }
  }

  // ---- 学生管理 ----
  function addStudent() {
    const input = document.getElementById('new-student-name');
    const pwInput = document.getElementById('new-student-password');
    const name = input.value.trim();
    const password = pwInput.value.trim() || generateRandomPin();
    if (!name) {
      showToast('请输入学生姓名', 'error');
      return;
    }
    const isAutoPin = !pwInput.value.trim();
    mutateAndSave(() => {
      state.students.push({
        id: generateId('s_'),
        name: name,
        points: 0,
        password: password,
        createdAt: new Date().toISOString(),
      });
    });
    pwInput.value = '';
    showToast('✅ 已添加 ' + name + (isAutoPin ? '（密码：' + password + '）' : ''), 'success');
  }

  function toggleBatchAdd() {
    const area = document.getElementById('batch-add-area');
    area.classList.toggle('hidden');
  }

  function batchAddStudents() {
    const textarea = document.getElementById('batch-student-names');
    const names = textarea.value.split('\n').map(s => s.trim()).filter(Boolean);
    if (names.length === 0) {
      showToast('请输入至少一个学生姓名', 'error');
      return;
    }
    mutateAndSave(() => {
      names.forEach(name => {
        state.students.push({
          id: generateId('s_'),
          name: name,
          points: 0,
          password: generateRandomPin(),
          createdAt: new Date().toISOString(),
        });
      });
    });
    document.getElementById('batch-add-area').classList.add('hidden');
    textarea.value = '';
    showToast('✅ 已批量添加 ' + names.length + ' 名学生', 'success');
  }

  function handlePointAdjust(target) {
    const studentId = target.dataset.studentId;
    const delta = parseInt(target.dataset.delta);
    const student = getById(state.students, studentId);
    if (!student) return;

    const input = document.getElementById('adjust-input-' + studentId);
    const confirmBtn = document.querySelector('[data-action="confirm-adjust"][data-student-id="' + studentId + '"]');

    if (input.classList.contains('hidden')) {
      input.classList.remove('hidden');
      confirmBtn.classList.remove('hidden');
      input.value = Math.abs(delta);
      input.dataset.pendingDelta = delta;
      input.focus();
      input.select();
    }
  }

  function confirmPointAdjust(studentId) {
    const input = document.getElementById('adjust-input-' + studentId);
    const amount = parseInt(input.value) || 1;
    const delta = parseInt(input.dataset.pendingDelta || '1');
    const change = delta > 0 ? amount : -amount;

    mutateAndSave(() => {
      const student = getById(state.students, studentId);
      if (student) {
        student.points = Math.max(0, student.points + change);
      }
    });

    // 高亮行
    const row = document.querySelector('[data-student-id="' + studentId + '"]');
    if (row) {
      row.classList.add('highlight');
      setTimeout(() => row.classList.remove('highlight'), 1000);
    }
    showToast((change >= 0 ? '✅ +' : '📉 ') + Math.abs(change) + ' 积分', change >= 0 ? 'success' : 'info');
  }

  function confirmDeleteStudent(studentId) {
    const student = getById(state.students, studentId);
    if (!student) return;
    document.getElementById('generic-modal-title').textContent = '删除学生';
    document.getElementById('generic-modal-body').innerHTML =
      '<p>确定要删除 <strong>' + escapeHtml(student.name) + '</strong> 吗？</p><p style="color:var(--color-text-light);font-size:0.85rem;">该学生的兑换记录会保留</p>';
    state.pendingGenericAction = () => {
      mutateAndSave(() => {
        state.students = removeById(state.students, studentId);
        if (state.currentStudentId === studentId) {
          state.currentStudentId = null;
        }
      });
      showToast('已删除学生', 'info');
    };
    showModal('modal-generic');
  }

  // ---- 物品管理 ----
  function handlePickIcon(target) {
    const picker = target.parentElement;
    picker.querySelectorAll('.icon-picker-btn').forEach(b => b.classList.remove('selected'));
    target.classList.add('selected');
  }

  function saveItemForm(poolType, editId) {
    const name = document.getElementById('item-form-name').value.trim();
    const cost = parseInt(document.getElementById('item-form-cost').value) || 1;
    const stock = parseInt(document.getElementById('item-form-stock').value);
    const selectedIcon = document.querySelector('.icon-picker-btn.selected');
    const icon = selectedIcon ? selectedIcon.dataset.emoji : '🎁';

    if (!name) { showToast('请输入物品名称', 'error'); return; }
    if (cost < 1) { showToast('积分必须大于0', 'error'); return; }

    let startDate = null, endDate = null;
    if (poolType === 'limited') {
      startDate = document.getElementById('item-form-start').value;
      endDate = document.getElementById('item-form-end').value;
      if (!startDate || !endDate) { showToast('请设置开始和结束时间', 'error'); return; }
      if (new Date(endDate) <= new Date(startDate)) { showToast('结束时间必须在开始时间之后', 'error'); return; }
    }

    // 获取图片（新选的或已有的）
    const imageUrl = state.pendingImageUrl !== undefined ? state.pendingImageUrl : (editId ? null : null);
    // 如果是编辑且没有新选图片，保留原图
    const useImageUrl = state.pendingImageUrl !== undefined ? state.pendingImageUrl :
      (editId ? undefined : null);

    mutateAndSave(() => {
      if (editId) {
        const arr = poolType === 'permanent' ? state.permanentItems : state.limitedItems;
        const existing = getById(arr, editId);
        if (existing) {
          existing.name = name;
          existing.cost = cost;
          existing.icon = icon;
          existing.stock = stock;
          if (useImageUrl !== undefined) existing.imageUrl = useImageUrl || null;
          if (poolType === 'limited') {
            existing.startDate = new Date(startDate).toISOString();
            existing.endDate = new Date(endDate).toISOString();
          }
        }
      } else {
        const base = {
          id: generateId(poolType === 'permanent' ? 'psi_' : 'lti_'),
          name, cost, icon, stock,
          imageUrl: imageUrl || null,
          enabled: true,
          createdAt: new Date().toISOString(),
        };
        if (poolType === 'limited') {
          base.startDate = new Date(startDate).toISOString();
          base.endDate = new Date(endDate).toISOString();
        }
        if (poolType === 'permanent') {
          state.permanentItems.push(base);
        } else {
          state.limitedItems.push(base);
        }
      }
    });

    state.editingItemType = null;
    state.editingItem = null;
    state.pendingImageUrl = undefined;
    showToast('✅ 物品已保存', 'success');
  }

  function editItem(itemId, poolType) {
    const arr = poolType === 'permanent' ? state.permanentItems : state.limitedItems;
    const item = getById(arr, itemId);
    if (!item) return;
    state.editingItemType = poolType;
    state.editingItem = item;
    state.pendingImageUrl = undefined; // 重置，等待用户新选图片
    renderTeacherDashboard();
  }

  function confirmDisableItem(itemId, poolType) {
    const arr = poolType === 'permanent' ? state.permanentItems : state.limitedItems;
    const item = getById(arr, itemId);
    if (!item) return;
    document.getElementById('generic-modal-title').textContent = '下架物品';
    document.getElementById('generic-modal-body').innerHTML =
      '<p>确定要下架 <strong>' + escapeHtml(item.name) + '</strong> 吗？</p><p style="color:var(--color-text-light);font-size:0.85rem;">学生将无法再兑换此物品，但已有记录保留</p>';
    state.pendingGenericAction = () => {
      mutateAndSave(() => {
        item.enabled = false;
      });
      showToast('已下架 ' + item.name, 'info');
    };
    showModal('modal-generic');
  }

  function confirmClearHistory() {
    document.getElementById('generic-modal-title').textContent = '清空兑换记录';
    document.getElementById('generic-modal-body').innerHTML =
      '<p>确定要<strong>清空所有兑换记录</strong>吗？</p><p style="color:var(--color-danger);">此操作不可恢复！</p>';
    state.pendingGenericAction = () => {
      mutateAndSave(() => {
        state.exchangeRecords = [];
      });
      showToast('已清空所有兑换记录', 'info');
    };
    showModal('modal-generic');
  }

  // ---- 兑换 ----
  function openExchangeModal(itemId, poolType) {
    const student = getById(state.students, state.currentStudentId);
    if (!student) return;

    const arr = poolType === 'permanent' ? state.permanentItems : state.limitedItems;
    const item = getById(arr, itemId);
    if (!item) return;

    // 验证
    if (item.stock === 0) { showToast('该物品已售罄', 'error'); return; }
    if (poolType === 'limited') {
      const cd = getCountdown(item.startDate, item.endDate);
      if (cd.isNotStarted) { showToast('该物品尚未开放兑换', 'error'); return; }
      if (cd.isExpired) { showToast('该物品兑换已结束', 'error'); return; }
    }
    if (student.points < item.cost) { showToast('积分不足！', 'error'); return; }

    // 渲染弹窗内容
    const body = document.getElementById('exchange-confirm-body');
    body.innerHTML = '<div class="exchange-detail">' +
      (item.imageUrl ? '<img src="' + item.imageUrl + '" class="item-image" style="width:90px;height:90px;" alt="">' : '<span class="exchange-icon">' + item.icon + '</span>') +
      '<span class="exchange-name">' + escapeHtml(item.name) + '</span>' +
      '<span class="item-cost">🪙 ' + item.cost + ' 积分</span>' +
      '<div class="exchange-points-row">' +
        '<div class="points-before"><span style="font-size:0.8rem;color:var(--color-text-light);">当前积分</span><span class="points-num">' + student.points + '</span></div>' +
        '<span class="points-arrow">→</span>' +
        '<div class="points-after"><span style="font-size:0.8rem;color:var(--color-text-light);">兑换后</span><span class="points-num">' + (student.points - item.cost) + '</span></div>' +
      '</div>' +
    '</div>';

    document.getElementById('btn-confirm-exchange').onclick = function () {
      executeExchange(student, item, poolType);
    };

    showModal('modal-exchange-confirm');
  }

  function executeExchange(student, item, poolType) {
    // 再次验证
    const freshStudent = getById(state.students, student.id);
    if (!freshStudent || freshStudent.points < item.cost) {
      showToast('积分不足！', 'error');
      hideAllModals();
      return;
    }

    const arr = poolType === 'permanent' ? state.permanentItems : state.limitedItems;
    const freshItem = getById(arr, item.id);
    if (!freshItem || !freshItem.enabled || freshItem.stock === 0) {
      showToast('该物品已不可兑换', 'error');
      hideAllModals();
      return;
    }

    if (poolType === 'limited') {
      const cd = getCountdown(freshItem.startDate, freshItem.endDate);
      if (cd.isNotStarted || cd.isExpired) {
        showToast('该物品不在兑换时间内', 'error');
        hideAllModals();
        return;
      }
    }

    mutateAndSave(() => {
      const s = getById(state.students, student.id);
      s.points -= freshItem.cost;

      if (freshItem.stock > 0) {
        freshItem.stock -= 1;
      }

      state.exchangeRecords.push({
        id: generateId('ex_'),
        studentId: student.id,
        studentName: student.name,
        itemId: freshItem.id,
        itemName: freshItem.name,
        itemCost: freshItem.cost,
        itemIcon: freshItem.icon,
        poolType: poolType,
        timestamp: new Date().toISOString(),
      });
    });

    hideAllModals();
    showConfetti();
    showToast('🎉 兑换成功！你获得了 ' + freshItem.name, 'success');
  }

  // ---- 数据导出导入 ----
  function exportData() {
    const data = {
      config: state.config,
      students: state.students,
      permanentItems: state.permanentItems,
      limitedItems: state.limitedItems,
      exchangeRecords: state.exchangeRecords,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'classgame-backup-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('📥 数据已导出', 'success');
  }

  function importData(jsonString) {
    try {
      const data = JSON.parse(jsonString);
      if (!data.students || !data.permanentItems || !data.limitedItems || !data.exchangeRecords) {
        throw new Error('数据格式不正确');
      }
      document.getElementById('generic-modal-title').textContent = '导入数据';
      document.getElementById('generic-modal-body').innerHTML =
        '<p>确定要导入数据吗？</p>' +
        '<p style="color:var(--color-danger);font-size:0.9rem;">⚠️ 当前数据将被覆盖！学生 ' + data.students.length + ' 人，物品 ' +
        (data.permanentItems.length + data.limitedItems.length) + ' 件，记录 ' + data.exchangeRecords.length + ' 条</p>';
      state.pendingGenericAction = () => {
        mutateAndSave(() => {
          if (data.config) state.config = { ...DEFAULT_CONFIG, ...data.config };
          state.students = data.students;
          state.permanentItems = data.permanentItems;
          state.limitedItems = data.limitedItems;
          state.exchangeRecords = data.exchangeRecords;
        });
        showToast('📤 数据已导入', 'success');
      };
      showModal('modal-generic');
    } catch (e) {
      showToast('❌ 文件格式错误，无法导入', 'error');
    }
  }

  // ---- 通用弹窗确认 ----
  function setupGenericModal() {
    document.getElementById('btn-generic-confirm').addEventListener('click', function () {
      if (state.pendingGenericAction) {
        state.pendingGenericAction();
        state.pendingGenericAction = null;
      }
      hideAllModals();
    });
  }

  // ---- 文件导入 ----
  function setupFileImport() {
    const fileInput = document.getElementById('import-file-input');
    fileInput.addEventListener('change', function () {
      const file = fileInput.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = function (e) {
        importData(e.target.result);
      };
      reader.readAsText(file);
      fileInput.value = '';
    });
  }

  // ---- 键盘支持 ----
  function setupKeyboard() {
    document.addEventListener('keydown', function (e) {
      // ESC 关闭弹窗
      if (e.key === 'Escape') {
        hideAllModals();
      }
      // Enter 在登录页面提交
      if (e.key === 'Enter' && state.currentScreen === 'teacher-login') {
        handleTeacherLogin();
      }
    });
  }

  // 获取学生头像（自定义 > 默认）
  function getStudentAvatar(student) {
    return student.avatar || STUDENT_AVATARS[Math.abs(hashCode(student.id)) % STUDENT_AVATARS.length];
  }

  // 辅助：字符串哈希
  function hashCode(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash |= 0;
    }
    return Math.abs(hash);
  }

  // ==================== 7. 初始化 ====================
  async function init() {
    // 1. 先加载本地数据
    const localData = loadAllData();

    // 2. 尝试从云端拉取
    var cloudData = await loadFromCloud();

    // 3. 合并：云端优先
    if (cloudData && cloudData.config) {
      state.config = { ...DEFAULT_CONFIG, ...cloudData.config };
      state.students = cloudData.students;
      state.permanentItems = cloudData.permanentItems;
      state.limitedItems = cloudData.limitedItems;
      state.exchangeRecords = cloudData.exchangeRecords;
      saveAllDataLocal();
    } else if (localData.config) {
      state.config = { ...DEFAULT_CONFIG, ...localData.config };
      if (!state.config.version || state.config.version < 3) {
        state.config.teacherPassword = DEFAULT_PASSWORD;
        state.config.version = 3;
        saveToLS(LS_KEYS.CONFIG, state.config);
      }
      state.students = localData.students || [];
      state.permanentItems = localData.permanentItems || [];
      state.limitedItems = localData.limitedItems || [];
      state.exchangeRecords = localData.exchangeRecords || [];
      syncToCloud();
    } else {
      seedDefaultData();
    }

    // 恢复学生登录
    state.currentStudentId = localData.currentStudentId || null;
    if (state.currentStudentId && getById(state.students, state.currentStudentId)) {
      state.currentScreen = 'student';
    }

    // 设置事件
    setupEventDelegation();
    setupGenericModal();
    setupFileImport();
    setupKeyboard();

    window.addEventListener('storage', function (e) {
      if (e.key && e.key.startsWith('classgame_')) {
        var fresh = loadAllData();
        state.config = { ...DEFAULT_CONFIG, ...fresh.config };
        state.students = fresh.students;
        state.permanentItems = fresh.permanentItems;
        state.limitedItems = fresh.limitedItems;
        state.exchangeRecords = fresh.exchangeRecords;
        if (state.currentScreen === 'student' || state.currentScreen === 'teacher') {
          renderCurrentScreen();
        }
      }
    });

    // 定时同步（每3秒检查云端更新）
    cloudPollTimer = setInterval(pollCloud, 3000);

    // 初始渲染
    navigateTo(state.currentScreen);
  }

  // 启动！
  document.addEventListener('DOMContentLoaded', init);
})();
