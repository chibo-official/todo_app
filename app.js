/* ==========================================================================
   TaskPulse Team - Core App Engine with Large Inputs & Admin Dashboard
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  // Storage Keys
  const STORAGE_KEY_TASKS = 'taskpulse_tasks_v1';
  const STORAGE_KEY_SETTINGS = 'taskpulse_settings_v1';
  const STORAGE_KEY_MEMBERS = 'taskpulse_members_v1';
  const STORAGE_KEY_ACTIVE_USER = 'taskpulse_active_user_v1';

  // App State
  let tasks = [];
  let members = [];
  let activeUserId = '';
  let settings = {
    soundEnabled: true,
    vibrationEnabled: true,
    theme: 'dark'
  };

  let activeAssigneeFilter = 'all';
  let activeStatusFilter = 'all';
  let activeCategory = 'all';
  let searchQuery = '';
  let sortBy = 'dueDate';
  let tempSubtasks = [];

  let recognition = null;
  let isListening = false;

  // DOM Elements
  const appElement = document.body;
  const taskListEl = document.getElementById('taskList');
  const emptyStateEl = document.getElementById('emptyState');
  const currentDateDisplay = document.getElementById('currentDateDisplay');

  // Active User Switcher
  const activeUserBtn = document.getElementById('activeUserBtn');
  const activeUserAvatar = document.getElementById('activeUserAvatar');
  const activeUserNameText = document.getElementById('activeUserNameText');
  const userSwitchModal = document.getElementById('userSwitchModal');
  const userSwitchCloseBtn = document.getElementById('userSwitchCloseBtn');
  const userSwitchList = document.getElementById('userSwitchList');

  // Admin Dashboard Modal Elements
  const openAdminDashboardBtn = document.getElementById('openAdminDashboardBtn');
  const navAdminBtn = document.getElementById('navAdminBtn');
  const adminDashboardModal = document.getElementById('adminDashboardModal');
  const adminDashboardCloseBtn = document.getElementById('adminDashboardCloseBtn');
  const kpiTotalTasks = document.getElementById('kpiTotalTasks');
  const kpiInProgressTasks = document.getElementById('kpiInProgressTasks');
  const kpiCompletionRate = document.getElementById('kpiCompletionRate');
  const kpiOverdueTasks = document.getElementById('kpiOverdueTasks');
  const adminMatrixTableBody = document.getElementById('adminMatrixTableBody');
  const adminCategoryBreakdownList = document.getElementById('adminCategoryBreakdownList');

  // Dashboard Stats & Workload
  const completionRateText = document.getElementById('completionRateText');
  const tasksCountSummary = document.getElementById('tasksCountSummary');
  const progressRingCircle = document.getElementById('progressRingCircle');
  const countTodoPill = document.getElementById('countTodoPill');
  const countInProgressPill = document.getElementById('countInProgressPill');
  const countReviewPill = document.getElementById('countReviewPill');

  const toggleWorkloadBtn = document.getElementById('toggleWorkloadBtn');
  const teamWorkloadList = document.getElementById('teamWorkloadList');
  const workloadChevron = document.getElementById('workloadChevron');

  // Badges & Filter Tabs
  const badgeAll = document.getElementById('badgeAll');
  const badgeTodo = document.getElementById('badgeTodo');
  const badgeInProgress = document.getElementById('badgeInProgress');
  const badgeReview = document.getElementById('badgeReview');
  const badgeCompleted = document.getElementById('badgeCompleted');

  const assigneeFilterBar = document.getElementById('assigneeFilterBar');
  const filterTabs = document.querySelectorAll('.filter-tab');
  const categoryPills = document.querySelectorAll('.category-pill');
  const sortSelect = document.getElementById('sortSelect');
  const searchInput = document.getElementById('searchInput');
  const searchClearBtn = document.getElementById('searchClearBtn');

  // Header & Modals
  const themeToggleBtn = document.getElementById('themeToggleBtn');
  const menuBtn = document.getElementById('menuBtn');
  const navMenuBtn = document.getElementById('navMenuBtn');

  // Task Modal
  const taskModal = document.getElementById('taskModal');
  const modalTitle = document.getElementById('modalTitle');
  const modalCloseBtn = document.getElementById('modalCloseBtn');
  const cancelModalBtn = document.getElementById('cancelModalBtn');
  const taskForm = document.getElementById('taskForm');
  const taskIdInput = document.getElementById('taskIdInput');
  const taskTitleInput = document.getElementById('taskTitleInput');
  const taskDescInput = document.getElementById('taskDescInput');
  const taskCategorySelect = document.getElementById('taskCategorySelect');
  const taskDueDateInput = document.getElementById('taskDueDateInput');
  const assigneeSelectorList = document.getElementById('assigneeSelectorList');
  const saveBtnText = document.getElementById('saveBtnText');

  // Subtasks Builder
  const subtasksBuilderList = document.getElementById('subtasksBuilderList');
  const newSubtaskInput = document.getElementById('newSubtaskInput');
  const addSubtaskBtn = document.getElementById('addSubtaskBtn');

  // Voice Input Buttons
  const quickVoiceBtn = document.getElementById('quickVoiceBtn');
  const modalVoiceBtn = document.getElementById('modalVoiceBtn');
  const navVoiceBtn = document.getElementById('navVoiceBtn');
  const voiceStatusText = document.getElementById('voiceStatusText');

  // Quick Add Form (Desktop)
  const quickAddForm = document.getElementById('quickAddForm');
  const quickAddInput = document.getElementById('quickAddInput');

  // FAB
  const mobileFabBtn = document.getElementById('mobileFabBtn');

  // Settings & Team Management Modal
  const settingsModal = document.getElementById('settingsModal');
  const settingsCloseBtn = document.getElementById('settingsCloseBtn');
  const teamMemberListContainer = document.getElementById('teamMemberListContainer');
  const newMemberNameInput = document.getElementById('newMemberNameInput');
  const addMemberBtn = document.getElementById('addMemberBtn');
  const soundToggle = document.getElementById('soundToggle');
  const vibrateToggle = document.getElementById('vibrateToggle');
  const exportDataBtn = document.getElementById('exportDataBtn');
  const importFileInput = document.getElementById('importFileInput');
  const clearAllDataBtn = document.getElementById('clearAllDataBtn');
  const toastContainer = document.getElementById('toastContainer');

  const memberColors = ['#6366f1', '#ec4899', '#10b981', '#f59e0b', '#8b5cf6', '#06b6d4', '#f97316'];

  init();

  function init() {
    loadMembers();
    loadActiveUser();
    loadSettings();
    loadTasks();
    setupDateDisplay();
    setupEventListeners();
    setupSpeechRecognition();
    render();
  }

  /* ==========================================================================
     Data Loading & Storage
     ========================================================================== */
  function loadMembers() {
    const raw = localStorage.getItem(STORAGE_KEY_MEMBERS);
    if (raw) {
      try { members = JSON.parse(raw); } catch (e) { members = getPresetMembers(); }
    } else {
      members = getPresetMembers();
      saveMembers();
    }
  }

  function saveMembers() {
    localStorage.setItem(STORAGE_KEY_MEMBERS, JSON.stringify(members));
  }

  function getPresetMembers() {
    return [
      { id: 'm_tanaka', name: '田中', color: '#6366f1' },
      { id: 'm_sato', name: '佐藤', color: '#ec4899' },
      { id: 'm_suzuki', name: '鈴木', color: '#10b981' }
    ];
  }

  function loadActiveUser() {
    const saved = localStorage.getItem(STORAGE_KEY_ACTIVE_USER);
    if (saved && members.some(m => m.id === saved)) {
      activeUserId = saved;
    } else {
      activeUserId = members[0] ? members[0].id : 'm_tanaka';
    }
    updateActiveUserHeaderUI();
  }

  function saveActiveUser() {
    localStorage.setItem(STORAGE_KEY_ACTIVE_USER, activeUserId);
    updateActiveUserHeaderUI();
  }

  function updateActiveUserHeaderUI() {
    const currentMember = members.find(m => m.id === activeUserId) || members[0];
    if (currentMember) {
      activeUserAvatar.textContent = currentMember.name.slice(0, 1);
      activeUserAvatar.style.backgroundColor = currentMember.color;
      activeUserNameText.textContent = currentMember.name;
    }
  }

  function loadTasks() {
    const raw = localStorage.getItem(STORAGE_KEY_TASKS);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        tasks = parsed.map(t => migrateTaskSchema(t));
      } catch (e) {
        tasks = getDemoTasks();
      }
    } else {
      tasks = getDemoTasks();
      saveTasks();
    }
  }

  function migrateTaskSchema(t) {
    let status = t.status;
    if (!status) { status = t.completed ? 'completed' : 'todo'; }
    let assignees = Array.isArray(t.assignees) ? t.assignees : [];
    if (assignees.length === 0 && t.assignee) { assignees = [t.assignee]; }
    return {
      ...t,
      status,
      completed: status === 'completed',
      assignees
    };
  }

  function saveTasks() {
    localStorage.setItem(STORAGE_KEY_TASKS, JSON.stringify(tasks));
  }

  function loadSettings() {
    const raw = localStorage.getItem(STORAGE_KEY_SETTINGS);
    if (raw) {
      try { settings = { ...settings, ...JSON.parse(raw) }; } catch (e) {}
    }
    applyTheme(settings.theme);
    soundToggle.checked = settings.soundEnabled;
    vibrateToggle.checked = settings.vibrationEnabled;
  }

  function saveSettings() {
    localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(settings));
  }

  function getDemoTasks() {
    const now = new Date();
    const todayStr = new Date(now.getTime() + 4 * 60 * 60 * 1000).toISOString().slice(0, 16);
    return [
      {
        id: 'demo-1',
        title: '新機能の企画案・デザインレビュー',
        desc: 'チーム全員で確認待ちの課題を確認する',
        priority: 'high',
        category: 'work',
        dueDate: todayStr,
        status: 'in_progress',
        completed: false,
        assignees: ['m_tanaka', 'm_sato'],
        createdAt: new Date().toISOString(),
        subtasks: [
          { id: 's1', title: 'ワイヤーフレーム作成', completed: true },
          { id: 's2', title: '担当者割り振りの修正', completed: false }
        ]
      },
      {
        id: 'demo-2',
        title: '週次進捗ミーティングの資料準備',
        desc: '佐藤さんに確認を依頼する',
        priority: 'medium',
        category: 'work',
        dueDate: '',
        status: 'review',
        completed: false,
        assignees: ['m_sato'],
        createdAt: new Date().toISOString(),
        subtasks: []
      },
      {
        id: 'demo-3',
        title: 'オフィス備品・文房具の発注',
        desc: '',
        priority: 'low',
        category: 'shopping',
        dueDate: '',
        status: 'todo',
        completed: false,
        assignees: ['m_suzuki'],
        createdAt: new Date().toISOString(),
        subtasks: []
      }
    ];
  }

  /* ==========================================================================
     UI & Theme Helpers
     ========================================================================== */
  function applyTheme(theme) {
    settings.theme = theme;
    if (theme === 'light') {
      appElement.classList.remove('dark-theme');
      appElement.classList.add('light-theme');
    } else {
      appElement.classList.remove('light-theme');
      appElement.classList.add('dark-theme');
    }
    saveSettings();
  }

  function setupDateDisplay() {
    const now = new Date();
    const options = { month: 'long', day: 'numeric', weekday: 'short' };
    currentDateDisplay.textContent = now.toLocaleDateString('ja-JP', options);
  }

  function showToast(message, icon = 'ri-information-line') {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<i class="${icon}"></i> <span>${escapeHtml(message)}</span>`;
    toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(-12px)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 2500);
  }

  function triggerVibration(pattern = 30) {
    if (settings.vibrationEnabled && 'vibrate' in navigator) {
      navigator.vibrate(pattern);
    }
  }

  function playSuccessSound() {
    if (!settings.soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      const frequencies = [523.25, 659.25, 783.99];
      frequencies.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);
        gain.gain.setValueAtTime(0.12, now + idx * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.25);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 0.25);
      });
    } catch (e) {}
  }

  /* ==========================================================================
     Speech Recognition Engine
     ========================================================================== */
  function setupSpeechRecognition() {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) return;

    recognition = new SpeechRec();
    recognition.lang = 'ja-JP';
    recognition.continuous = false;
    recognition.interimResults = true;

    recognition.onstart = () => {
      isListening = true;
      updateVoiceUI(true);
      showToast('音声認識中... 話してください', 'ri-mic-line');
    };

    recognition.onresult = (event) => {
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        transcript += event.results[i][0].transcript;
      }
      if (taskModal.classList.contains('hidden')) {
        openTaskModal(null, transcript);
      } else {
        taskTitleInput.value = transcript;
      }
    };

    recognition.onerror = (event) => {
      isListening = false;
      updateVoiceUI(false);
      showToast('音声認識エラー: ' + event.error, 'ri-error-warning-line');
    };

    recognition.onend = () => {
      isListening = false;
      updateVoiceUI(false);
    };
  }

  function toggleVoiceInput() {
    if (!recognition) {
      showToast('お使いのブラウザは音声入力に対応していません', 'ri-error-warning-line');
      return;
    }
    if (isListening) {
      recognition.stop();
    } else {
      triggerVibration(20);
      try { recognition.start(); } catch (e) { recognition.stop(); }
    }
  }

  function updateVoiceUI(active) {
    if (active) {
      modalVoiceBtn.classList.add('listening');
      voiceStatusText.classList.remove('hidden');
      voiceStatusText.textContent = '🎙️ 音声入力中...（話すと自動入力）';
    } else {
      modalVoiceBtn.classList.remove('listening');
      voiceStatusText.classList.add('hidden');
    }
  }

  /* ==========================================================================
     Task Filtering & Sorting Logic
     ========================================================================== */
  function getFilteredTasks() {
    return tasks.filter(task => {
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchTitle = task.title.toLowerCase().includes(q);
        const matchDesc = task.desc ? task.desc.toLowerCase().includes(q) : false;
        const matchAssignee = task.assignees.some(aId => {
          const m = members.find(mem => mem.id === aId);
          return m && m.name.toLowerCase().includes(q);
        });
        if (!matchTitle && !matchDesc && !matchAssignee) return false;
      }

      if (activeAssigneeFilter === 'my') {
        if (!task.assignees.includes(activeUserId)) return false;
      } else if (activeAssigneeFilter === 'unassigned') {
        if (task.assignees.length > 0) return false;
      } else if (activeAssigneeFilter !== 'all') {
        if (!task.assignees.includes(activeAssigneeFilter)) return false;
      }

      if (activeStatusFilter !== 'all') {
        if (task.status !== activeStatusFilter) return false;
      }

      if (activeCategory !== 'all' && task.category !== activeCategory) {
        return false;
      }

      return true;
    }).sort((a, b) => {
      if (sortBy === 'dueDate') {
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return new Date(a.dueDate) - new Date(b.dueDate);
      } else if (sortBy === 'status') {
        const sOrder = { in_progress: 1, review: 2, todo: 3, completed: 4 };
        return (sOrder[a.status] || 9) - (sOrder[b.status] || 9);
      } else if (sortBy === 'priority') {
        const pMap = { high: 3, medium: 2, low: 1 };
        return pMap[b.priority] - pMap[a.priority];
      } else {
        return new Date(b.createdAt) - new Date(a.createdAt);
      }
    });
  }

  /* ==========================================================================
     Render Methods
     ========================================================================== */
  function render() {
    renderAssigneeFilterBar();
    updateBadgesAndDashboard();
    renderTeamWorkloadList();
    renderTaskList();
  }

  function renderAssigneeFilterBar() {
    assigneeFilterBar.innerHTML = `
      <button class="assignee-pill ${activeAssigneeFilter === 'all' ? 'active' : ''}" data-assignee="all">全員のタスク</button>
      <button class="assignee-pill ${activeAssigneeFilter === 'my' ? 'active' : ''}" data-assignee="my">👤 自分の担当</button>
      <button class="assignee-pill ${activeAssigneeFilter === 'unassigned' ? 'active' : ''}" data-assignee="unassigned">❓ 未割り当て</button>
      ${members.map(m => `
        <button class="assignee-pill ${activeAssigneeFilter === m.id ? 'active' : ''}" data-assignee="${m.id}">
          <span class="assignee-pill-avatar" style="background-color: ${m.color}">${m.name.slice(0, 1)}</span>
          <span>${escapeHtml(m.name)}</span>
        </button>
      `).join('')}
    `;

    assigneeFilterBar.querySelectorAll('.assignee-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        activeAssigneeFilter = btn.dataset.assignee;
        render();
      });
    });
  }

  function updateBadgesAndDashboard() {
    const total = tasks.length;
    const todoCount = tasks.filter(t => t.status === 'todo').length;
    const inProgressCount = tasks.filter(t => t.status === 'in_progress').length;
    const reviewCount = tasks.filter(t => t.status === 'review').length;
    const completedCount = tasks.filter(t => t.status === 'completed').length;

    badgeAll.textContent = total;
    badgeTodo.textContent = todoCount;
    badgeInProgress.textContent = inProgressCount;
    badgeReview.textContent = reviewCount;
    badgeCompleted.textContent = completedCount;

    countTodoPill.textContent = `⚪ 未着手: ${todoCount}`;
    countInProgressPill.textContent = `🟡 進行中: ${inProgressCount}`;
    countReviewPill.textContent = `🟣 確認待ち: ${reviewCount}`;

    const rate = total > 0 ? Math.round((completedCount / total) * 100) : 0;
    completionRateText.textContent = `${rate}%`;
    tasksCountSummary.textContent = `全 ${total} 件中 ${completedCount} 件完了`;

    const strokeDash = 194.7;
    const offset = strokeDash - (rate / 100) * strokeDash;
    progressRingCircle.style.strokeDasharray = `${strokeDash} ${strokeDash}`;
    progressRingCircle.style.strokeDashoffset = offset;
  }

  function renderTeamWorkloadList() {
    teamWorkloadList.innerHTML = '';
    members.forEach(m => {
      const assignedTasks = tasks.filter(t => t.assignees.includes(m.id));
      const mTotal = assignedTasks.length;
      const mCompleted = assignedTasks.filter(t => t.status === 'completed').length;
      const mInProgress = assignedTasks.filter(t => t.status === 'in_progress').length;

      const pct = mTotal > 0 ? Math.round((mCompleted / mTotal) * 100) : 0;

      const item = document.createElement('div');
      item.className = 'workload-member-item';
      item.innerHTML = `
        <div class="workload-member-info">
          <span class="user-avatar" style="width:22px;height:22px;font-size:0.7rem;background-color:${m.color}">${m.name.slice(0, 1)}</span>
          <span>${escapeHtml(m.name)}</span>
        </div>
        <div class="workload-bar-bg">
          <div class="workload-bar-fill" style="width: ${pct}%; background-color: ${m.color};"></div>
        </div>
        <div class="workload-member-count">
          <span>${mCompleted}/${mTotal} 件 (${mInProgress}進行中)</span>
        </div>
      `;
      teamWorkloadList.appendChild(item);
    });
  }

  function renderTaskList() {
    const list = getFilteredTasks();
    taskListEl.innerHTML = '';

    if (list.length === 0) {
      emptyStateEl.classList.remove('hidden');
      if (searchQuery) {
        document.getElementById('emptyTitle').textContent = '検索結果がありません';
        document.getElementById('emptyText').textContent = `「${searchQuery}」に一致するタスクは見つかりませんでした。`;
      } else {
        document.getElementById('emptyTitle').textContent = '該当するタスクはありません';
        document.getElementById('emptyText').textContent = '＋ ボタンから仕事を作成して担当者を割り振ってみましょう！';
      }
      return;
    }

    emptyStateEl.classList.add('hidden');

    list.forEach(task => {
      const cardWrapper = createTaskCardElement(task);
      taskListEl.appendChild(cardWrapper);
    });
  }

  function createTaskCardElement(task) {
    const wrapper = document.createElement('div');
    wrapper.className = 'task-item-wrapper';
    wrapper.dataset.id = task.id;

    const swipeBg = document.createElement('div');
    swipeBg.className = 'swipe-bg swipe-bg-left';
    swipeBg.innerHTML = `<span class="swipe-left-text"><i class="ri-checkbox-circle-fill"></i> 完了</span><span class="swipe-right-text"><i class="ri-delete-bin-fill"></i> 削除</span>`;

    const card = document.createElement('div');
    card.className = `task-card ${task.status === 'completed' ? 'completed' : ''}`;

    const statusMap = {
      todo: { label: '⚪ 未着手', class: 'status-badge-todo' },
      in_progress: { label: '🟡 進行中', class: 'status-badge-in_progress' },
      review: { label: '🟣 確認待ち', class: 'status-badge-review' },
      completed: { label: '🟢 完了', class: 'status-badge-completed' }
    };
    const sInfo = statusMap[task.status] || statusMap.todo;

    let assigneesHTML = '';
    if (task.assignees && task.assignees.length > 0) {
      assigneesHTML = `
        <div class="assignees-chip-list">
          ${task.assignees.map(aId => {
            const m = members.find(mem => mem.id === aId);
            if (!m) return '';
            return `
              <span class="assignee-chip" style="background-color: ${m.color}">
                <span class="assignee-chip-avatar">${m.name.slice(0, 1)}</span>
                <span>${escapeHtml(m.name)}</span>
              </span>
            `;
          }).join('')}
        </div>
      `;
    } else {
      assigneesHTML = `<span class="meta-badge priority-low"><i class="ri-question-line"></i> 未割り当て</span>`;
    }

    let subtaskHTML = '';
    if (task.subtasks && task.subtasks.length > 0) {
      const subTotal = task.subtasks.length;
      const subDone = task.subtasks.filter(s => s.completed).length;
      const subPercent = Math.round((subDone / subTotal) * 100);

      subtaskHTML = `
        <div class="subtasks-progress-container">
          <div class="subtasks-progress-header">
            <span>チェックリスト (${subDone}/${subTotal})</span>
            <span>${subPercent}%</span>
          </div>
          <div class="subtask-bar-bg">
            <div class="subtask-bar-fill" style="width: ${subPercent}%"></div>
          </div>
          <div class="subtasks-list-inline">
            ${task.subtasks.map(s => `
              <div class="subtask-item-inline ${s.completed ? 'done' : ''}" data-taskid="${task.id}" data-subid="${s.id}">
                <i class="${s.completed ? 'ri-checkbox-circle-fill' : 'ri-checkbox-blank-circle-line'}"></i>
                <span>${escapeHtml(s.title)}</span>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }

    let dueBadgeHTML = '';
    if (task.dueDate) {
      const dueInfo = formatDueDate(task.dueDate);
      dueBadgeHTML = `<span class="meta-badge due-tag ${dueInfo.isOverdue ? 'overdue' : ''}"><i class="ri-time-line"></i> ${dueInfo.text}</span>`;
    }

    const categoryLabels = {
      work: '💼 仕事',
      private: '🏠 プライベート',
      shopping: '🛒 買い物',
      idea: '💡 アイデア',
      health: '🏋️ 健康'
    };

    const priorityLabels = {
      high: '<span class="meta-badge priority-high"><i class="ri-fire-fill"></i> 高</span>',
      medium: '<span class="meta-badge priority-medium"><i class="ri-flag-2-fill"></i> 中</span>',
      low: '<span class="meta-badge priority-low"><i class="ri-flag-2-line"></i> 低</span>'
    };

    card.innerHTML = `
      <div class="task-header">
        <button class="cycle-status-btn ${sInfo.class}" data-action="cycleStatus" title="クリックで進捗を次のステップに移行">
          <span>${sInfo.label}</span>
          <i class="ri-arrow-right-s-line"></i>
        </button>

        <div class="task-main-info">
          <h4 class="task-title">${escapeHtml(task.title)}</h4>
          ${task.desc ? `<p class="task-desc">${escapeHtml(task.desc)}</p>` : ''}
          <div class="task-meta-row">
            ${assigneesHTML}
            ${priorityLabels[task.priority] || ''}
            <span class="meta-badge category-tag">${categoryLabels[task.category] || 'カテゴリなし'}</span>
            ${dueBadgeHTML}
          </div>
          ${subtaskHTML}
        </div>

        <div class="task-actions">
          <button class="task-action-btn edit-btn" title="編集" data-action="edit">
            <i class="ri-pencil-line"></i>
          </button>
          <button class="task-action-btn delete-btn" title="削除" data-action="delete">
            <i class="ri-delete-bin-line"></i>
          </button>
        </div>
      </div>
    `;

    wrapper.appendChild(swipeBg);
    wrapper.appendChild(card);

    attachSwipeEvents(wrapper, card, swipeBg, task);

    card.addEventListener('click', (e) => {
      const action = e.target.closest('[data-action]')?.dataset.action;
      const subtaskItem = e.target.closest('.subtask-item-inline');

      if (subtaskItem) {
        toggleSubtask(subtaskItem.dataset.taskid, subtaskItem.dataset.subid);
        return;
      }

      if (action === 'cycleStatus') {
        cycleTaskStatus(task.id);
      } else if (action === 'edit') {
        openTaskModal(task);
      } else if (action === 'delete') {
        deleteTask(task.id);
      }
    });

    return wrapper;
  }

  /* ==========================================================================
     Touch Swipe Gestures
     ========================================================================== */
  function attachSwipeEvents(wrapper, card, swipeBg, task) {
    let startX = 0;
    let currentX = 0;
    let isSwiping = false;

    card.addEventListener('touchstart', (e) => {
      startX = e.touches[0].clientX;
      isSwiping = true;
      card.style.transition = 'none';
    }, { passive: true });

    card.addEventListener('touchmove', (e) => {
      if (!isSwiping) return;
      currentX = e.touches[0].clientX - startX;

      if (Math.abs(currentX) > 10) {
        card.style.transform = `translateX(${currentX}px)`;

        if (currentX > 0) {
          swipeBg.className = 'swipe-bg swipe-bg-left';
          swipeBg.querySelector('.swipe-left-text').style.opacity = '1';
          swipeBg.querySelector('.swipe-right-text').style.opacity = '0';
        } else {
          swipeBg.className = 'swipe-bg swipe-bg-right';
          swipeBg.querySelector('.swipe-left-text').style.opacity = '0';
          swipeBg.querySelector('.swipe-right-text').style.opacity = '1';
        }
      }
    }, { passive: true });

    card.addEventListener('touchend', () => {
      if (!isSwiping) return;
      isSwiping = false;
      card.style.transition = 'transform 0.25s ease';

      const threshold = 90;
      if (currentX > threshold) {
        card.style.transform = `translateX(${wrapper.offsetWidth}px)`;
        triggerVibration(40);
        setTimeout(() => setTaskStatus(task.id, 'completed'), 200);
      } else if (currentX < -threshold) {
        card.style.transform = `translateX(-${wrapper.offsetWidth}px)`;
        triggerVibration([30, 30]);
        setTimeout(() => deleteTask(task.id), 200);
      } else {
        card.style.transform = 'translateX(0)';
      }
      currentX = 0;
    });
  }

  /* ==========================================================================
     Task Actions
     ========================================================================== */
  function cycleTaskStatus(id) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    const statusFlow = ['todo', 'in_progress', 'review', 'completed'];
    const curIdx = statusFlow.indexOf(task.status);
    const nextStatus = statusFlow[(curIdx + 1) % statusFlow.length];

    setTaskStatus(id, nextStatus);
  }

  function setTaskStatus(id, newStatus) {
    const task = tasks.find(t => t.id === id);
    if (task) {
      task.status = newStatus;
      task.completed = newStatus === 'completed';
      saveTasks();

      const statusLabels = {
        todo: '⚪ 未着手',
        in_progress: '🟡 進行中',
        review: '🟣 確認待ち',
        completed: '🟢 完了'
      };

      if (newStatus === 'completed') {
        playSuccessSound();
        triggerVibration(40);
      } else {
        triggerVibration(20);
      }

      showToast(`ステータスを「${statusLabels[newStatus]}」に変更しました`);
      render();
    }
  }

  function deleteTask(id) {
    const index = tasks.findIndex(t => t.id === id);
    if (index !== -1) {
      const removed = tasks.splice(index, 1)[0];
      saveTasks();
      triggerVibration(20);
      showToast(`「${removed.title}」を削除しました`, 'ri-delete-bin-line');
      render();
    }
  }

  function toggleSubtask(taskId, subtaskId) {
    const task = tasks.find(t => t.id === taskId);
    if (task && task.subtasks) {
      const sub = task.subtasks.find(s => s.id === subtaskId);
      if (sub) {
        sub.completed = !sub.completed;
        saveTasks();
        triggerVibration(15);
        render();
      }
    }
  }

  /* ==========================================================================
     Modal Forms & Large Assignee Card Selection
     ========================================================================== */
  function openTaskModal(task = null, presetTitle = '') {
    tempSubtasks = [];

    renderAssigneeSelectorList(task ? task.assignees : [activeUserId]);

    if (task) {
      modalTitle.textContent = '仕事・タスクの変更・更新';
      saveBtnText.textContent = '✓ この内容で変更を保存する';
      taskIdInput.value = task.id;
      taskTitleInput.value = task.title;
      taskDescInput.value = task.desc || '';
      taskCategorySelect.value = task.category || 'work';
      taskDueDateInput.value = task.dueDate || '';

      const priorityRadio = document.querySelector(`input[name="priority"][value="${task.priority}"]`);
      if (priorityRadio) priorityRadio.checked = true;

      const statusRadio = document.querySelector(`input[name="status"][value="${task.status}"]`);
      if (statusRadio) statusRadio.checked = true;

      tempSubtasks = task.subtasks ? JSON.parse(JSON.stringify(task.subtasks)) : [];
    } else {
      modalTitle.textContent = '新しい仕事の追加・割り振り';
      saveBtnText.textContent = '＋ この内容で確定・タスクを追加する';
      taskIdInput.value = '';
      taskTitleInput.value = presetTitle;
      taskDescInput.value = '';
      taskCategorySelect.value = activeCategory !== 'all' ? activeCategory : 'work';

      const defaultDate = new Date();
      defaultDate.setHours(18, 0, 0, 0);
      taskDueDateInput.value = defaultDate.toISOString().slice(0, 16);

      const defaultPriority = document.querySelector('input[name="priority"][value="medium"]');
      if (defaultPriority) defaultPriority.checked = true;

      const defaultStatus = document.querySelector('input[name="status"][value="todo"]');
      if (defaultStatus) defaultStatus.checked = true;
    }

    renderSubtasksBuilder();
    taskModal.classList.remove('hidden');
    setTimeout(() => taskTitleInput.focus(), 150);
  }

  function closeTaskModal() {
    taskModal.classList.add('hidden');
    if (isListening && recognition) recognition.stop();
  }

  // Large Interactive Assignee Cards Grid
  function renderAssigneeSelectorList(selectedAssigneeIds = []) {
    assigneeSelectorList.innerHTML = '';
    members.forEach(m => {
      const isSelected = selectedAssigneeIds.includes(m.id);
      const card = document.createElement('label');
      card.className = `assignee-select-card ${isSelected ? 'selected' : ''}`;
      card.innerHTML = `
        <input type="checkbox" name="assignees" value="${m.id}" ${isSelected ? 'checked' : ''}>
        <span class="user-avatar" style="width:30px;height:30px;font-size:0.85rem;background-color:${m.color}">${m.name.slice(0, 1)}</span>
        <span class="assignee-select-name">${escapeHtml(m.name)}</span>
        <i class="ri-checkbox-circle-fill assignee-select-check"></i>
      `;

      card.querySelector('input').addEventListener('change', (e) => {
        if (e.target.checked) card.classList.add('selected');
        else card.classList.remove('selected');
      });

      assigneeSelectorList.appendChild(card);
    });
  }

  function renderSubtasksBuilder() {
    subtasksBuilderList.innerHTML = '';
    tempSubtasks.forEach((sub, idx) => {
      const div = document.createElement('div');
      div.className = 'subtask-builder-item';
      div.innerHTML = `
        <i class="${sub.completed ? 'ri-checkbox-circle-line' : 'ri-checkbox-blank-circle-line'}"></i>
        <span>${escapeHtml(sub.title)}</span>
        <button type="button" class="icon-btn" style="width:24px;height:24px;font-size:0.8rem;">
          <i class="ri-close-line"></i>
        </button>
      `;
      div.querySelector('button').addEventListener('click', () => {
        tempSubtasks.splice(idx, 1);
        renderSubtasksBuilder();
      });
      subtasksBuilderList.appendChild(div);
    });
  }

  function handleFormSubmit(e) {
    e.preventDefault();
    const title = taskTitleInput.value.trim();
    if (!title) {
      showToast('タイトルを入力してください', 'ri-alert-line');
      return;
    }

    const editingId = taskIdInput.value;
    const priority = document.querySelector('input[name="priority"]:checked')?.value || 'medium';
    const status = document.querySelector('input[name="status"]:checked')?.value || 'todo';
    const category = taskCategorySelect.value;
    const dueDate = taskDueDateInput.value;
    const desc = taskDescInput.value.trim();

    const selectedAssignees = Array.from(document.querySelectorAll('input[name="assignees"]:checked')).map(cb => cb.value);

    if (editingId) {
      const task = tasks.find(t => t.id === editingId);
      if (task) {
        task.title = title;
        task.desc = desc;
        task.priority = priority;
        task.status = status;
        task.completed = status === 'completed';
        task.category = category;
        task.dueDate = dueDate;
        task.assignees = selectedAssignees;
        task.subtasks = tempSubtasks;
      }
      showToast('仕事の情報を保存・更新しました！', 'ri-check-line');
    } else {
      const newTask = {
        id: 'task_' + Date.now(),
        title,
        desc,
        priority,
        status,
        completed: status === 'completed',
        category,
        dueDate,
        assignees: selectedAssignees,
        createdAt: new Date().toISOString(),
        subtasks: tempSubtasks
      };
      tasks.unshift(newTask);
      showToast('新しいタスクを保存・追加しました！', 'ri-sparkles-line');
    }

    saveTasks();
    closeTaskModal();
    render();
  }

  /* ==========================================================================
     ADMIN MANAGEMENT DASHBOARD ENGINE
     ========================================================================== */
  function openAdminDashboard() {
    renderAdminDashboard();
    adminDashboardModal.classList.remove('hidden');
  }

  function renderAdminDashboard() {
    const total = tasks.length;
    const inProgress = tasks.filter(t => t.status === 'in_progress').length;
    const completed = tasks.filter(t => t.status === 'completed').length;
    const now = new Date();

    const overdue = tasks.filter(t => {
      if (!t.dueDate || t.status === 'completed') return false;
      return new Date(t.dueDate) < now;
    }).length;

    const rate = total > 0 ? Math.round((completed / total) * 100) : 0;

    kpiTotalTasks.textContent = total;
    kpiInProgressTasks.textContent = inProgress;
    kpiCompletionRate.textContent = `${rate}%`;
    kpiOverdueTasks.textContent = overdue;

    // Render Matrix Table
    adminMatrixTableBody.innerHTML = '';
    members.forEach(m => {
      const assigned = tasks.filter(t => t.assignees.includes(m.id));
      const mTotal = assigned.length;
      const mTodo = assigned.filter(t => t.status === 'todo').length;
      const mInProgress = assigned.filter(t => t.status === 'in_progress').length;
      const mReview = assigned.filter(t => t.status === 'review').length;
      const mCompleted = assigned.filter(t => t.status === 'completed').length;
      const mPct = mTotal > 0 ? Math.round((mCompleted / mTotal) * 100) : 0;

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>
          <div style="display:flex;align-items:center;gap:8px;">
            <span class="user-avatar" style="width:24px;height:24px;font-size:0.7rem;background-color:${m.color}">${m.name.slice(0, 1)}</span>
            <strong>${escapeHtml(m.name)}</strong>
          </div>
        </td>
        <td><strong>${mTotal} 件</strong></td>
        <td><span style="color:var(--status-todo-color)">${mTodo}</span></td>
        <td><span style="color:var(--status-in-progress-color)">${mInProgress}</span></td>
        <td><span style="color:var(--status-review-color)">${mReview}</span></td>
        <td><span style="color:var(--status-completed-color);font-weight:700;">${mCompleted}</span></td>
        <td><strong>${mPct}%</strong></td>
      `;
      adminMatrixTableBody.appendChild(tr);
    });

    // Unassigned row in table
    const unassignedTasks = tasks.filter(t => t.assignees.length === 0);
    if (unassignedTasks.length > 0) {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><span style="color:var(--text-muted)">❓ 未割り当て</span></td>
        <td><strong>${unassignedTasks.length} 件</strong></td>
        <td>${unassignedTasks.filter(t => t.status === 'todo').length}</td>
        <td>${unassignedTasks.filter(t => t.status === 'in_progress').length}</td>
        <td>${unassignedTasks.filter(t => t.status === 'review').length}</td>
        <td>${unassignedTasks.filter(t => t.status === 'completed').length}</td>
        <td>-</td>
      `;
      adminMatrixTableBody.appendChild(tr);
    }

    // Render Category Breakdown
    const catLabels = {
      work: '💼 仕事',
      private: '🏠 プライベート',
      shopping: '🛒 買い物',
      idea: '💡 アイデア',
      health: '🏋️ 健康'
    };

    adminCategoryBreakdownList.innerHTML = '';
    Object.keys(catLabels).forEach(catKey => {
      const catTasks = tasks.filter(t => t.category === catKey);
      const catCount = catTasks.length;
      const catPct = total > 0 ? Math.round((catCount / total) * 100) : 0;

      const div = document.createElement('div');
      div.className = 'cat-breakdown-item';
      div.innerHTML = `
        <span class="cat-breakdown-label">${catLabels[catKey]}</span>
        <div class="cat-breakdown-bar-bg">
          <div class="cat-breakdown-bar-fill" style="width: ${catPct}%"></div>
        </div>
        <span class="cat-breakdown-count">${catCount}件 (${catPct}%)</span>
      `;
      adminCategoryBreakdownList.appendChild(div);
    });
  }

  /* ==========================================================================
     Active User Switcher & Team Management
     ========================================================================== */
  function openUserSwitchModal() {
    userSwitchList.innerHTML = '';
    members.forEach(m => {
      const isActive = m.id === activeUserId;
      const item = document.createElement('div');
      item.className = `user-switch-item ${isActive ? 'active' : ''}`;
      item.innerHTML = `
        <span class="user-avatar" style="width:32px;height:32px;font-size:0.85rem;background-color:${m.color}">${m.name.slice(0, 1)}</span>
        <span style="flex:1">${escapeHtml(m.name)}</span>
        ${isActive ? '<i class="ri-check-line" style="color:var(--accent-primary);font-size:1.2rem;"></i>' : ''}
      `;
      item.addEventListener('click', () => {
        activeUserId = m.id;
        saveActiveUser();
        userSwitchModal.classList.add('hidden');
        showToast(`操作ユーザーを「${m.name}」に変更しました`);
        render();
      });
      userSwitchList.appendChild(item);
    });
    userSwitchModal.classList.remove('hidden');
  }

  function renderTeamManagementList() {
    teamMemberListContainer.innerHTML = '';
    members.forEach((m, idx) => {
      const div = document.createElement('div');
      div.className = 'team-member-edit-item';
      div.innerHTML = `
        <div class="member-edit-info">
          <span class="user-avatar" style="width:24px;height:24px;font-size:0.7rem;background-color:${m.color}">${m.name.slice(0, 1)}</span>
          <span>${escapeHtml(m.name)}</span>
        </div>
        ${members.length > 1 ? `
          <button type="button" class="icon-btn" style="width:28px;height:28px;font-size:0.9rem;" title="削除">
            <i class="ri-delete-bin-line"></i>
          </button>
        ` : ''}
      `;

      const deleteBtn = div.querySelector('button');
      if (deleteBtn) {
        deleteBtn.addEventListener('click', () => {
          members.splice(idx, 1);
          if (activeUserId === m.id) {
            activeUserId = members[0].id;
            saveActiveUser();
          }
          saveMembers();
          renderTeamManagementList();
          render();
          showToast(`「${m.name}」さんを削除しました`);
        });
      }
      teamMemberListContainer.appendChild(div);
    });
  }

  /* ==========================================================================
     Event Listeners Setup
     ========================================================================== */
  function setupEventListeners() {
    // Admin Dashboard Triggers
    openAdminDashboardBtn.addEventListener('click', openAdminDashboard);
    navAdminBtn.addEventListener('click', openAdminDashboard);
    adminDashboardCloseBtn.addEventListener('click', () => adminDashboardModal.classList.add('hidden'));

    // Theme Toggle
    themeToggleBtn.addEventListener('click', () => {
      const newTheme = settings.theme === 'dark' ? 'light' : 'dark';
      applyTheme(newTheme);
      showToast(`${newTheme === 'dark' ? 'ダーク' : 'ライト'}テーマに切り替えました`);
    });

    // User Switcher
    activeUserBtn.addEventListener('click', openUserSwitchModal);
    userSwitchCloseBtn.addEventListener('click', () => userSwitchModal.classList.add('hidden'));

    // Workload Accordion Toggle
    toggleWorkloadBtn.addEventListener('click', () => {
      teamWorkloadList.classList.toggle('hidden');
      workloadChevron.classList.toggle('ri-arrow-up-s-line');
      workloadChevron.classList.toggle('ri-arrow-down-s-line');
    });

    // Quick Add Form
    quickAddForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = quickAddInput.value.trim();
      if (val) {
        openTaskModal(null, val);
        quickAddInput.value = '';
      }
    });

    quickVoiceBtn.addEventListener('click', toggleVoiceInput);
    modalVoiceBtn.addEventListener('click', toggleVoiceInput);
    navVoiceBtn.addEventListener('click', toggleVoiceInput);
    mobileFabBtn.addEventListener('click', () => openTaskModal());

    // Search Box
    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value.trim();
      if (searchQuery) searchClearBtn.classList.remove('hidden');
      else searchClearBtn.classList.add('hidden');
      render();
    });

    searchClearBtn.addEventListener('click', () => {
      searchInput.value = '';
      searchQuery = '';
      searchClearBtn.classList.add('hidden');
      render();
    });

    // Status Filter Tabs
    filterTabs.forEach(tab => {
      tab.addEventListener('click', () => {
        filterTabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        activeStatusFilter = tab.dataset.status;
        render();
      });
    });

    // Category Pills
    categoryPills.forEach(pill => {
      pill.addEventListener('click', () => {
        categoryPills.forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        activeCategory = pill.dataset.category;
        render();
      });
    });

    // Sort Dropdown
    sortSelect.addEventListener('change', (e) => {
      sortBy = e.target.value;
      render();
    });

    // Task Modal Close & Form Submit
    modalCloseBtn.addEventListener('click', closeTaskModal);
    cancelModalBtn.addEventListener('click', closeTaskModal);
    taskForm.addEventListener('submit', handleFormSubmit);

    // Subtask Builder
    addSubtaskBtn.addEventListener('click', () => {
      const val = newSubtaskInput.value.trim();
      if (val) {
        tempSubtasks.push({ id: 'sub_' + Date.now(), title: val, completed: false });
        newSubtaskInput.value = '';
        renderSubtasksBuilder();
      }
    });

    newSubtaskInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); addSubtaskBtn.click(); }
    });

    // Settings Modal
    menuBtn.addEventListener('click', () => {
      renderTeamManagementList();
      settingsModal.classList.remove('hidden');
    });
    navMenuBtn.addEventListener('click', () => {
      renderTeamManagementList();
      settingsModal.classList.remove('hidden');
    });
    settingsCloseBtn.addEventListener('click', () => settingsModal.classList.add('hidden'));

    addMemberBtn.addEventListener('click', () => {
      const name = newMemberNameInput.value.trim();
      if (name) {
        const randomColor = memberColors[members.length % memberColors.length];
        const newMember = {
          id: 'm_' + Date.now(),
          name,
          color: randomColor
        };
        members.push(newMember);
        saveMembers();
        newMemberNameInput.value = '';
        renderTeamManagementList();
        render();
        showToast(`新メンバー「${name}」さんを追加しました！`, 'ri-user-add-line');
      }
    });

    soundToggle.addEventListener('change', (e) => {
      settings.soundEnabled = e.target.checked;
      saveSettings();
    });

    vibrateToggle.addEventListener('change', (e) => {
      settings.vibrationEnabled = e.target.checked;
      saveSettings();
    });

    // Export Data JSON
    exportDataBtn.addEventListener('click', () => {
      const backupData = { tasks, members, settings };
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backupData, null, 2));
      const downloadAnchor = document.createElement('a');
      const dateStr = new Date().toISOString().slice(0, 10);
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute("download", `taskpulse-team-backup-${dateStr}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      showToast('チームデータをエクスポートしました', 'ri-download-2-line');
    });

    // Import Data JSON
    importFileInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const imported = JSON.parse(event.target.result);
          if (Array.isArray(imported)) {
            tasks = imported.map(t => migrateTaskSchema(t));
          } else if (imported.tasks) {
            tasks = imported.tasks.map(t => migrateTaskSchema(t));
            if (imported.members) members = imported.members;
          }
          saveTasks();
          saveMembers();
          render();
          settingsModal.classList.add('hidden');
          showToast('チームデータを復元しました！', 'ri-upload-2-line');
        } catch (err) {
          alert('ファイルの読み込みに失敗しました。');
        }
      };
      reader.readAsText(file);
    });

    // Clear All Data
    clearAllDataBtn.addEventListener('click', () => {
      if (confirm('すべてのタスク・チーム設定を初期化します。本当によろしいですか？')) {
        tasks = [];
        members = getPresetMembers();
        saveTasks();
        saveMembers();
        render();
        settingsModal.classList.add('hidden');
        showToast('すべてのデータを初期化しました', 'ri-delete-bin-line');
      }
    });
  }

  /* ==========================================================================
     Formatters & Helpers
     ========================================================================== */
  function formatDueDate(isoStr) {
    if (!isoStr) return { text: '', isOverdue: false };
    const dateObj = new Date(isoStr);
    const now = new Date();

    const isToday = dateObj.toDateString() === now.toDateString();
    const isOverdue = dateObj < now && !isToday;

    const timeStr = dateObj.toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' });
    let text = '';

    if (isToday) {
      text = `今日 ${timeStr}`;
    } else {
      const month = dateObj.getMonth() + 1;
      const day = dateObj.getDate();
      text = `${month}/${day} ${timeStr}`;
    }

    if (isOverdue) {
      text = `超過 (${text})`;
    }

    return { text, isOverdue };
  }

  function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>"']/g, (m) => {
      return {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
      }[m];
    });
  }
});
