/* ==========================================================================
   TaskPulse - Core App Engine (JS)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  // State Storage Keys
  const STORAGE_KEY_TASKS = 'taskpulse_tasks_v1';
  const STORAGE_KEY_SETTINGS = 'taskpulse_settings_v1';

  // App State
  let tasks = [];
  let settings = {
    soundEnabled: true,
    vibrationEnabled: true,
    theme: 'dark'
  };

  let activeFilter = 'all';
  let activeCategory = 'all';
  let searchQuery = '';
  let sortBy = 'dueDate';
  let tempSubtasks = [];

  // Speech Recognition Instance
  let recognition = null;
  let isListening = false;

  // DOM Elements
  const appElement = document.body;
  const taskListEl = document.getElementById('taskList');
  const emptyStateEl = document.getElementById('emptyState');
  const currentDateDisplay = document.getElementById('currentDateDisplay');

  // Dashboard Stats
  const completionRateText = document.getElementById('completionRateText');
  const tasksCountSummary = document.getElementById('tasksCountSummary');
  const progressRingCircle = document.getElementById('progressRingCircle');

  // Badges
  const badgeAll = document.getElementById('badgeAll');
  const badgeToday = document.getElementById('badgeToday');
  const badgeUpcoming = document.getElementById('badgeUpcoming');
  const badgeCompleted = document.getElementById('badgeCompleted');

  // Search & Filter
  const searchInput = document.getElementById('searchInput');
  const searchClearBtn = document.getElementById('searchClearBtn');
  const filterTabs = document.querySelectorAll('.filter-tab');
  const categoryPills = document.querySelectorAll('.category-pill');
  const sortSelect = document.getElementById('sortSelect');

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

  // Settings Modal
  const settingsModal = document.getElementById('settingsModal');
  const settingsCloseBtn = document.getElementById('settingsCloseBtn');
  const soundToggle = document.getElementById('soundToggle');
  const vibrateToggle = document.getElementById('vibrateToggle');
  const exportDataBtn = document.getElementById('exportDataBtn');
  const importFileInput = document.getElementById('importFileInput');
  const clearAllDataBtn = document.getElementById('clearAllDataBtn');
  const toastContainer = document.getElementById('toastContainer');

  // Initial Setup
  init();

  function init() {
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
  function loadTasks() {
    const raw = localStorage.getItem(STORAGE_KEY_TASKS);
    if (raw) {
      try {
        tasks = JSON.parse(raw);
      } catch (e) {
        console.error('Failed to parse saved tasks', e);
        tasks = getDemoTasks();
      }
    } else {
      tasks = getDemoTasks();
      saveTasks();
    }
  }

  function saveTasks() {
    localStorage.setItem(STORAGE_KEY_TASKS, JSON.stringify(tasks));
  }

  function loadSettings() {
    const raw = localStorage.getItem(STORAGE_KEY_SETTINGS);
    if (raw) {
      try {
        settings = { ...settings, ...JSON.parse(raw) };
      } catch (e) {
        console.error('Failed to parse settings', e);
      }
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
        title: 'TaskPulseの機能を確認する',
        desc: 'スマホでスワイプ操作や音声入力を試してみましょう！',
        priority: 'high',
        category: 'work',
        dueDate: todayStr,
        completed: false,
        createdAt: new Date().toISOString(),
        subtasks: [
          { id: 's1', title: '左右スワイプを試す', completed: true },
          { id: 's2', title: 'マイクボタンで音声入力', completed: false }
        ]
      },
      {
        id: 'demo-2',
        title: '夕食の食材を買い物に行く',
        desc: '牛乳、卵、野菜、鶏肉',
        priority: 'medium',
        category: 'shopping',
        dueDate: '',
        completed: false,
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

  // Synthesize soft success sound via Web Audio API
  function playSuccessSound() {
    if (!settings.soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;

      // Arpeggio chord sweep (C5 -> E5 -> G5)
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
    } catch (e) {
      // AudioContext muted or blocked
    }
  }

  /* ==========================================================================
     Speech Recognition Engine
     ========================================================================== */
  function setupSpeechRecognition() {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      console.log('Speech Recognition not supported in this browser.');
      return;
    }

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
      console.error('Speech error', event.error);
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
      try {
        recognition.start();
      } catch (e) {
        recognition.stop();
      }
    }
  }

  function updateVoiceUI(active) {
    if (active) {
      modalVoiceBtn.classList.add('listening');
      voiceStatusText.classList.remove('hidden');
      voiceStatusText.textContent = '🎙️ 音声入力中...（話し終えると自動入力）';
    } else {
      modalVoiceBtn.classList.remove('listening');
      voiceStatusText.classList.add('hidden');
    }
  }

  /* ==========================================================================
     Task Filtering & Sorting Logic
     ========================================================================== */
  function getFilteredTasks() {
    const todayStr = new Date().toISOString().slice(0, 10);

    return tasks.filter(task => {
      // Search query
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchTitle = task.title.toLowerCase().includes(q);
        const matchDesc = task.desc ? task.desc.toLowerCase().includes(q) : false;
        if (!matchTitle && !matchDesc) return false;
      }

      // Category filter
      if (activeCategory !== 'all' && task.category !== activeCategory) {
        return false;
      }

      // Status Filter
      if (activeFilter === 'today') {
        if (!task.dueDate) return false;
        const taskDate = task.dueDate.slice(0, 10);
        return taskDate === todayStr && !task.completed;
      } else if (activeFilter === 'upcoming') {
        if (!task.dueDate) return false;
        const taskDate = task.dueDate.slice(0, 10);
        return taskDate > todayStr && !task.completed;
      } else if (activeFilter === 'completed') {
        return task.completed;
      }

      return true;
    }).sort((a, b) => {
      // Completed items always go to bottom unless filtering completed tab
      if (activeFilter !== 'completed') {
        if (a.completed !== b.completed) {
          return a.completed ? 1 : -1;
        }
      }

      if (sortBy === 'dueDate') {
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return new Date(a.dueDate) - new Date(b.dueDate);
      } else if (sortBy === 'priority') {
        const pMap = { high: 3, medium: 2, low: 1 };
        return pMap[b.priority] - pMap[a.priority];
      } else if (sortBy === 'title') {
        return a.title.localeCompare(b.title, 'ja');
      } else {
        // createdAt
        return new Date(b.createdAt) - new Date(a.createdAt);
      }
    });
  }

  /* ==========================================================================
     Render Methods
     ========================================================================== */
  function render() {
    updateBadgesAndDashboard();
    renderTaskList();
  }

  function updateBadgesAndDashboard() {
    const total = tasks.length;
    const completedCount = tasks.filter(t => t.completed).length;
    const todayStr = new Date().toISOString().slice(0, 10);

    const todayCount = tasks.filter(t => t.dueDate && t.dueDate.slice(0, 10) === todayStr && !t.completed).length;
    const upcomingCount = tasks.filter(t => t.dueDate && t.dueDate.slice(0, 10) > todayStr && !t.completed).length;

    badgeAll.textContent = total;
    badgeToday.textContent = todayCount;
    badgeUpcoming.textContent = upcomingCount;
    badgeCompleted.textContent = completedCount;

    // Calculate Completion Rate %
    const rate = total > 0 ? Math.round((completedCount / total) * 100) : 0;
    completionRateText.textContent = `${rate}%`;
    tasksCountSummary.textContent = `全 ${total} 件中 ${completedCount} 件完了`;

    // SVG Progress Ring (circumference = 2 * PI * 28 = 175.9)
    const strokeDash = 175.9;
    const offset = strokeDash - (rate / 100) * strokeDash;
    progressRingCircle.style.strokeDasharray = `${strokeDash} ${strokeDash}`;
    progressRingCircle.style.strokeDashoffset = offset;
  }

  function renderTaskList() {
    const list = getFilteredTasks();
    taskListEl.innerHTML = '';

    if (list.length === 0) {
      emptyStateEl.classList.remove('hidden');
      if (searchQuery) {
        document.getElementById('emptyTitle').textContent = '検索結果がありません';
        document.getElementById('emptyText').textContent = `「${searchQuery}」に一致するToDoは見つかりませんでした。`;
      } else {
        document.getElementById('emptyTitle').textContent = 'タスクはありません';
        document.getElementById('emptyText').textContent = '＋ ボタンや音声入力で新しいToDoを追加しましょう！';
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

    // Swipe Background indicators
    const swipeBg = document.createElement('div');
    swipeBg.className = 'swipe-bg swipe-bg-left';
    swipeBg.innerHTML = `<span class="swipe-left-text"><i class="ri-checkbox-circle-fill"></i> 完了</span><span class="swipe-right-text"><i class="ri-delete-bin-fill"></i> 削除</span>`;

    const card = document.createElement('div');
    card.className = `task-card ${task.completed ? 'completed' : ''}`;

    // Subtasks summary calculation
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

    // Due Date Badge Text
    let dueBadgeHTML = '';
    if (task.dueDate) {
      const dueInfo = formatDueDate(task.dueDate);
      dueBadgeHTML = `<span class="meta-badge due-tag ${dueInfo.isOverdue ? 'overdue' : ''}"><i class="ri-time-line"></i> ${dueInfo.text}</span>`;
    }

    // Category Label Map
    const categoryLabels = {
      work: '💼 仕事',
      private: '🏠 プライベート',
      shopping: '🛒 買い物',
      idea: '💡 アイデア',
      health: '🏋️ 健康'
    };

    // Priority Badge Map
    const priorityLabels = {
      high: '<span class="meta-badge priority-high"><i class="ri-fire-fill"></i> 優先度: 高</span>',
      medium: '<span class="meta-badge priority-medium"><i class="ri-flag-2-fill"></i> 優先度: 中</span>',
      low: '<span class="meta-badge priority-low"><i class="ri-flag-2-line"></i> 優先度: 低</span>'
    };

    card.innerHTML = `
      <div class="task-header">
        <div class="custom-checkbox" data-action="toggle">
          <i class="ri-check-line"></i>
        </div>
        <div class="task-main-info">
          <h4 class="task-title">${escapeHtml(task.title)}</h4>
          ${task.desc ? `<p class="task-desc">${escapeHtml(task.desc)}</p>` : ''}
          <div class="task-meta-row">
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

    // Attach Touch Swipe Gestures
    attachSwipeEvents(wrapper, card, swipeBg, task);

    // Click Delegation inside Card
    card.addEventListener('click', (e) => {
      const action = e.target.closest('[data-action]')?.dataset.action;
      const subtaskItem = e.target.closest('.subtask-item-inline');

      if (subtaskItem) {
        const tId = subtaskItem.dataset.taskid;
        const sId = subtaskItem.dataset.subid;
        toggleSubtask(tId, sId);
        return;
      }

      if (action === 'toggle') {
        toggleTask(task.id);
      } else if (action === 'edit') {
        openTaskModal(task);
      } else if (action === 'delete') {
        deleteTask(task.id);
      }
    });

    return wrapper;
  }

  /* ==========================================================================
     Touch Swipe Gestures (Mobile Optimization)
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

      // Only handle horizontal swipes
      if (Math.abs(currentX) > 10) {
        card.style.transform = `translateX(${currentX}px)`;

        if (currentX > 0) {
          // Swiping Right -> Complete Action
          swipeBg.className = 'swipe-bg swipe-bg-left';
          swipeBg.querySelector('.swipe-left-text').style.opacity = '1';
          swipeBg.querySelector('.swipe-right-text').style.opacity = '0';
        } else {
          // Swiping Left -> Delete Action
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

      const threshold = 90; // px to trigger action

      if (currentX > threshold) {
        // Complete Task
        card.style.transform = `translateX(${wrapper.offsetWidth}px)`;
        triggerVibration(40);
        setTimeout(() => toggleTask(task.id), 200);
      } else if (currentX < -threshold) {
        // Delete Task
        card.style.transform = `translateX(-${wrapper.offsetWidth}px)`;
        triggerVibration([30, 30]);
        setTimeout(() => deleteTask(task.id), 200);
      } else {
        // Reset position
        card.style.transform = 'translateX(0)';
      }
      currentX = 0;
    });
  }

  /* ==========================================================================
     Task Actions (CRUD)
     ========================================================================== */
  function toggleTask(id) {
    const task = tasks.find(t => t.id === id);
    if (task) {
      task.completed = !task.completed;
      saveTasks();
      if (task.completed) {
        playSuccessSound();
        triggerVibration(30);
        showToast(`「${task.title}」を完了にしました`, 'ri-checkbox-circle-fill');
      }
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
     Modal Forms & Subtask Builder
     ========================================================================== */
  function openTaskModal(task = null, presetTitle = '') {
    tempSubtasks = [];

    if (task) {
      modalTitle.textContent = 'タスクを編集';
      taskIdInput.value = task.id;
      taskTitleInput.value = task.title;
      taskDescInput.value = task.desc || '';
      taskCategorySelect.value = task.category || 'private';
      taskDueDateInput.value = task.dueDate || '';

      const priorityRadio = document.querySelector(`input[name="priority"][value="${task.priority}"]`);
      if (priorityRadio) priorityRadio.checked = true;

      tempSubtasks = task.subtasks ? JSON.parse(JSON.stringify(task.subtasks)) : [];
    } else {
      modalTitle.textContent = '新しいタスク';
      taskIdInput.value = '';
      taskTitleInput.value = presetTitle;
      taskDescInput.value = '';
      taskCategorySelect.value = activeCategory !== 'all' ? activeCategory : 'private';

      // Default due date to today evening
      const defaultDate = new Date();
      defaultDate.setHours(18, 0, 0, 0);
      taskDueDateInput.value = defaultDate.toISOString().slice(0, 16);

      const defaultPriority = document.querySelector('input[name="priority"][value="medium"]');
      if (defaultPriority) defaultPriority.checked = true;
    }

    renderSubtasksBuilder();
    taskModal.classList.remove('hidden');
    setTimeout(() => taskTitleInput.focus(), 150);
  }

  function closeTaskModal() {
    taskModal.classList.add('hidden');
    if (isListening && recognition) {
      recognition.stop();
    }
  }

  function renderSubtasksBuilder() {
    subtasksBuilderList.innerHTML = '';
    tempSubtasks.forEach((sub, idx) => {
      const div = document.createElement('div');
      div.className = 'subtask-builder-item';
      div.innerHTML = `
        <i class="${sub.completed ? 'ri-checkbox-circle-line' : 'ri-checkbox-blank-circle-line'}"></i>
        <span>${escapeHtml(sub.title)}</span>
        <button type="button" class="icon-btn" style="width:24px;height:24px;font-size:0.8rem;" data-index="${idx}">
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
    const category = taskCategorySelect.value;
    const dueDate = taskDueDateInput.value;
    const desc = taskDescInput.value.trim();

    if (editingId) {
      const task = tasks.find(t => t.id === editingId);
      if (task) {
        task.title = title;
        task.desc = desc;
        task.priority = priority;
        task.category = category;
        task.dueDate = dueDate;
        task.subtasks = tempSubtasks;
      }
      showToast('タスクを更新しました', 'ri-check-line');
    } else {
      const newTask = {
        id: 'task_' + Date.now(),
        title,
        desc,
        priority,
        category,
        dueDate,
        completed: false,
        createdAt: new Date().toISOString(),
        subtasks: tempSubtasks
      };
      tasks.unshift(newTask);
      showToast('新しいタスクを追加しました', 'ri-sparkles-line');
    }

    saveTasks();
    closeTaskModal();
    render();
  }

  /* ==========================================================================
     Event Listeners Setup
     ========================================================================== */
  function setupEventListeners() {
    // Theme Toggle
    themeToggleBtn.addEventListener('click', () => {
      const newTheme = settings.theme === 'dark' ? 'light' : 'dark';
      applyTheme(newTheme);
      showToast(`${newTheme === 'dark' ? 'ダーク' : 'ライト'}テーマに切り替えました`);
    });

    // Quick Add Desktop Form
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

    // Mobile FAB
    mobileFabBtn.addEventListener('click', () => openTaskModal());

    // Search Box
    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value.trim();
      if (searchQuery) {
        searchClearBtn.classList.remove('hidden');
      } else {
        searchClearBtn.classList.add('hidden');
      }
      render();
    });

    searchClearBtn.addEventListener('click', () => {
      searchInput.value = '';
      searchQuery = '';
      searchClearBtn.classList.add('hidden');
      render();
    });

    // Filter Tabs
    filterTabs.forEach(tab => {
      tab.addEventListener('click', () => {
        filterTabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        activeFilter = tab.dataset.filter;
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

    // Modal Close
    modalCloseBtn.addEventListener('click', closeTaskModal);
    cancelModalBtn.addEventListener('click', closeTaskModal);
    taskForm.addEventListener('submit', handleFormSubmit);

    // Add Subtask button in modal
    addSubtaskBtn.addEventListener('click', () => {
      const val = newSubtaskInput.value.trim();
      if (val) {
        tempSubtasks.push({
          id: 'sub_' + Date.now(),
          title: val,
          completed: false
        });
        newSubtaskInput.value = '';
        renderSubtasksBuilder();
      }
    });

    newSubtaskInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        addSubtaskBtn.click();
      }
    });

    // Settings Modal
    menuBtn.addEventListener('click', () => settingsModal.classList.remove('hidden'));
    navMenuBtn.addEventListener('click', () => settingsModal.classList.remove('hidden'));
    settingsCloseBtn.addEventListener('click', () => settingsModal.classList.add('hidden'));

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
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(tasks, null, 2));
      const downloadAnchor = document.createElement('a');
      const dateStr = new Date().toISOString().slice(0, 10);
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute("download", `taskpulse-backup-${dateStr}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      showToast('データをエクスポートしました', 'ri-download-2-line');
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
            tasks = imported;
            saveTasks();
            render();
            settingsModal.classList.add('hidden');
            showToast('データを正常にインポートしました！', 'ri-upload-2-line');
          } else {
            alert('無効な JSON フォーマットです。');
          }
        } catch (err) {
          alert('ファイルの読み込みに失敗しました。');
        }
      };
      reader.readAsText(file);
    });

    // Clear All Data
    clearAllDataBtn.addEventListener('click', () => {
      if (confirm('すべてのタスクデータを消去します。本当によろしいですか？')) {
        tasks = [];
        saveTasks();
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
