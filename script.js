/* ── STATE ── */
let tasks   = JSON.parse(localStorage.getItem('lav_t1') || '[]');
let habits  = JSON.parse(localStorage.getItem('lav_h1') || '[]');
let priority = 'medium', category = 'education', activeSection = 'todo';
let filters  = { todo:'all', academic:'all', planning:'all' };

/* ── THEME ── */
const modeBtn = document.getElementById('mode-btn');
let currentTheme = localStorage.getItem('lav_theme') || 'light';
function applyTheme() {
  document.documentElement.removeAttribute('data-theme');
  if (currentTheme !== 'light') document.documentElement.setAttribute('data-theme', 'dark');
  modeBtn.textContent = currentTheme === 'light' ? '🌙' : '☀️';
}
modeBtn.addEventListener('click', () => {
  currentTheme = currentTheme === 'light' ? 'dark' : 'light';
  localStorage.setItem('lav_theme', currentTheme);
  applyTheme();
});
applyTheme();

/* ── CLOCK ── */
function tick() {
  const n = new Date();
  document.getElementById('clk-h').textContent = String(n.getHours()).padStart(2,'0');
  document.getElementById('clk-m').textContent = String(n.getMinutes()).padStart(2,'0');
  document.getElementById('clk-s').textContent = String(n.getSeconds()).padStart(2,'0');
}
(function initDate(){
  const n = new Date();
  const M = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const D = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  document.getElementById('clk-date').textContent = `${M[n.getMonth()]} ${n.getDate()}, ${n.getFullYear()}`;
  document.getElementById('clk-day').textContent  = D[n.getDay()];
})();
tick(); setInterval(tick, 1000);

/* ── NAVIGATION ── */
document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.section-page').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    activeSection = btn.dataset.nav;
    document.getElementById('page-' + activeSection).classList.add('active');
    render();
  });
});

/* ── CHIPS ── */
document.querySelectorAll('.opt-chip[data-priority]').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.opt-chip[data-priority]').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    priority = btn.dataset.priority;
  });
});
document.querySelectorAll('.opt-chip[data-category]').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.opt-chip[data-category]').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    category = btn.dataset.category;
  });
});
document.querySelectorAll('.tab[data-filter]').forEach(btn => {
  btn.addEventListener('click', () => {
    const sec = btn.dataset.sec;
    document.querySelectorAll(`.tab[data-sec="${sec}"]`).forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    filters[sec] = btn.dataset.filter;
    render();
  });
});

document.getElementById('add-btn').addEventListener('click', addTask);
document.getElementById('task-input').addEventListener('keydown', e => { if (e.key === 'Enter') addTask(); });
document.getElementById('clear-btn').addEventListener('click', () => {
  if (confirm('🗑️ Clear all tasks?')) { tasks = []; save(); render(); }
});

function addTask() {
  const val = document.getElementById('task-input').value.trim();
  if (!val) return;
  tasks.push({ id: Date.now(), text: val, section: activeSection === 'academic' ? 'academic' : 'todo', done: false, priority, category, date: document.getElementById('task-date').value || '', created: new Date().toISOString() });
  document.getElementById('task-input').value = '';
  document.getElementById('task-date').value = '';
  save(); render();
}

function quickAcademic(txt) {
  tasks.push({ id: Date.now(), text: txt, section: 'academic', done: false, priority: 'medium', category: 'work', date: '', created: new Date().toISOString() });
  save(); render();
}

function render() {
  ['todo','academic'].forEach(sec => {
    const list = document.getElementById('list-' + sec);
    const filtered = tasks.filter(t => t.section === sec && matchFilter(t, filters[sec]));
    list.innerHTML = '';
    filtered.forEach(t => {
      const li = document.createElement('div');
      li.className = 'task-item' + (t.done ? ' done' : '');
      li.innerHTML = `<div class="checkbox">${t.done ? '✓' : ''}</div><div class="task-body"><div class="task-text">${t.text}</div><div class="task-meta"><span class="meta-tag tag-${t.priority}">${t.priority}</span><span class="task-meta-sep"></span><span class="meta-tag tag-${t.category}">${t.category}</span>${t.date ? `<span class="task-meta-sep"></span><span class="task-date-label">📅 ${t.date}</span>` : ''}</div></div><button class="del-btn">🗑️</button>`;
      li.querySelector('.checkbox').addEventListener('click', () => { t.done = !t.done; save(); render(); });
      li.querySelector('.del-btn').addEventListener('click', e => { e.stopPropagation(); tasks = tasks.filter(x => x.id !== t.id); save(); render(); });
      list.appendChild(li);
    });
    document.getElementById('empty-' + sec).style.display = filtered.length ? 'none' : 'flex';
  });
  renderPlanning(); renderHabits(); updateStats(); updateBadges();
}

function matchFilter(t, f) {
  if (f === 'all') return true;
  if (f === 'pending') return !t.done;
  if (f === 'done') return t.done;
  return true;
}

function renderPlanning() {
  const today = new Date().toISOString().split('T')[0];
  const weekEnd = new Date(); weekEnd.setDate(weekEnd.getDate() + 7);
  const weekEndStr = weekEnd.toISOString().split('T')[0];
  const todayTasks = tasks.filter(t => t.date === today && matchFilter(t, filters.planning));
  const weekTasks = tasks.filter(t => t.date > today && t.date <= weekEndStr && matchFilter(t, filters.planning));
  const laterTasks = tasks.filter(t => t.date > weekEndStr && matchFilter(t, filters.planning));
  ['today','week','later'].forEach(period => {
    const list = document.getElementById('list-planning-' + period);
    const arr = period === 'today' ? todayTasks : period === 'week' ? weekTasks : laterTasks;
    list.innerHTML = '';
    arr.forEach(t => {
      const li = document.createElement('div');
      li.className = 'task-item' + (t.done ? ' done' : '');
      li.innerHTML = `<div class="checkbox">${t.done ? '✓' : ''}</div><div class="task-body"><div class="task-text">${t.text}</div><div class="task-meta"><span class="meta-tag tag-${t.priority}">${t.priority}</span><span class="task-meta-sep"></span><span class="meta-tag tag-${t.category}">${t.category}</span><span class="task-meta-sep"></span><span class="task-date-label">📅 ${t.date}</span></div></div><button class="del-btn">🗑️</button>`;
      li.querySelector('.checkbox').addEventListener('click', () => { t.done = !t.done; save(); render(); });
      li.querySelector('.del-btn').addEventListener('click', e => { e.stopPropagation(); tasks = tasks.filter(x => x.id !== t.id); save(); render(); });
      list.appendChild(li);
    });
  });
  document.getElementById('empty-planning').style.display = (todayTasks.length + weekTasks.length + laterTasks.length) ? 'none' : 'block';
}

function updateStats() {
  const total = tasks.filter(t => t.section === 'todo' || t.section === 'academic').length;
  const done = tasks.filter(t => (t.section === 'todo' || t.section === 'academic') && t.done).length;
  document.getElementById('st-total').textContent = total;
  document.getElementById('st-done').textContent = done;
  document.getElementById('st-left').textContent = total - done;
  const pct = total ? Math.round((done / total) * 100) : 0;
  document.getElementById('prog-pct').textContent = pct + '%';
  document.getElementById('prog-fill').style.width = pct + '%';
  document.getElementById('st-habits').textContent = habits.length;
  document.getElementById('st-streak').textContent = habits.reduce((acc, h) => acc + h.completed.length, 0);
  const hDone = habits.filter(h => h.completed.includes(new Date().toDateString())).length;
  document.getElementById('st-hpct').textContent = habits.length ? Math.round((hDone / habits.length) * 100) + '%' : '0%';
}

function updateBadges() {
  const academicCount = tasks.filter(t => t.section === 'academic' && !t.done).length;
  const habitsDone = habits.filter(h => !h.completed.includes(new Date().toDateString())).length;
  const planningCount = tasks.filter(t => t.date && !t.done).length;
  setBadge('academic', academicCount); setBadge('habits', habitsDone); setBadge('planning', planningCount);
}

function setBadge(name, count) {
  const badge = document.getElementById('badge-' + name);
  badge.textContent = count;
  badge.classList.toggle('show', count > 0);
}

document.getElementById('add-habit-btn').addEventListener('click', () => {
  document.getElementById('habit-form').style.display = 'block';
});

function addHabit() {
  const name = document.getElementById('habit-name-input').value.trim();
  const icon = document.getElementById('habit-icon-select').value;
  if (!name) return;
  habits.push({ id: Date.now(), name, icon, completed: [] });
  document.getElementById('habit-name-input').value = '';
  document.getElementById('habit-form').style.display = 'none';
  saveHabits(); renderHabits();
}

function renderHabits() {
  const grid = document.getElementById('habit-grid');
  grid.innerHTML = '';
  habits.forEach(h => {
    const div = document.createElement('div');
    div.className = 'habit-item';
    const last7 = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - i); return d.toDateString(); }).reverse();
    div.innerHTML = `<div class="habit-icon">${h.icon}</div><div class="habit-body"><div class="habit-name">${h.name}</div><div class="habit-streak">🔥 ${h.completed.length} days</div></div><div class="habit-dots">${last7.map(dateStr => `<div class="hdot ${h.completed.includes(dateStr) ? 'done' : ''}" data-date="${dateStr}"></div>`).join('')}</div>`;
    div.querySelectorAll('.hdot').forEach(dot => {
      dot.addEventListener('click', e => {
        e.stopPropagation();
        const dateStr = dot.dataset.date;
        if (h.completed.includes(dateStr)) { h.completed = h.completed.filter(d => d !== dateStr); }
        else { h.completed.push(dateStr); }
        saveHabits(); renderHabits(); updateStats();
      });
    });
    grid.appendChild(div);
  });
  document.getElementById('empty-habits').style.display = habits.length ? 'none' : 'block';
}

function save() { localStorage.setItem('lav_t1', JSON.stringify(tasks)); }
function saveHabits() { localStorage.setItem('lav_h1', JSON.stringify(habits)); }

render();