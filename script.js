// Get local date function
function getLocalDate() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

// ========================================
// DATE-BASED TASKS STORAGE
// ========================================

let currentDashboardDate = getLocalDate();
let currentSpecialDate = getLocalDate();
let allTasksByDate = {};
let allSpecialTasksByDate = {};
let lastCheckedDate = getLocalDate();
let currentFilter = "all";

function loadTasksByDate() {
    // Use default key if no user logged in
    const userKey = currentUser?.email ? `taskflow_tasks_${currentUser.email}` : "taskflow_tasks_default";
    const stored = localStorage.getItem(userKey);
    allTasksByDate = stored ? JSON.parse(stored) : {};
    
    const storedSpecial = localStorage.getItem("taskflow_special_tasks_by_date");
    allSpecialTasksByDate = storedSpecial ? JSON.parse(storedSpecial) : {};
}

function saveTasksByDate() {
    const userKey = currentUser?.email ? `taskflow_tasks_${currentUser.email}` : "taskflow_tasks_default";
    localStorage.setItem(userKey, JSON.stringify(allTasksByDate));
    localStorage.setItem("taskflow_special_tasks_by_date", JSON.stringify(allSpecialTasksByDate));
}

function getTasksForDate(date) {
    if (!allTasksByDate[date]) allTasksByDate[date] = [];
    return allTasksByDate[date];
}

function setTasksForDate(date, tasksArray) {
    allTasksByDate[date] = tasksArray;
    saveTasksByDate();
}

function getSpecialCategoriesForDate(date) {
    if (!allSpecialTasksByDate[date]) {
        allSpecialTasksByDate[date] = {
            gym: { name: "Gym", icon: "💪", tasks: [] },
            study: { name: "Study", icon: "📚", tasks: [] },
            work: { name: "Work", icon: "💼", tasks: [] },
            personal: { name: "Personal", icon: "🧘", tasks: [] },
            other: { name: "Other", icon: "📌", tasks: [] },
            misc: { name: "Miscellaneous", icon: "🎯", tasks: [] }
        };
        saveTasksByDate();
    }
    return allSpecialTasksByDate[date];
}

function getStats(tasksArray) {
    const total = tasksArray.length;
    const completed = tasksArray.filter(t => t.completed).length;
    return { total, completed, pending: total - completed, important: tasksArray.filter(t => t.important && !t.completed).length };
}

function renderAll() {
    const tasksForDate = getTasksForDate(currentDashboardDate);
    const stats = getStats(tasksForDate);

    document.getElementById("totalTasks").innerText = stats.total;
    document.getElementById("completedTasks").innerText = stats.completed;
    document.getElementById("pendingTasks").innerText = stats.pending;
    document.getElementById("importantTasks").innerText = stats.important;

    let percent = stats.total === 0 ? 0 : Math.round((stats.completed / stats.total) * 100);
    document.getElementById("sidebarPercent").innerText = percent + "%";
    document.getElementById("sidebarFill").style.width = percent + "%";

    const today = getLocalDate();
    const dateNote = document.getElementById("dashboardDateNote");
    const addTaskBtn = document.getElementById("addTaskBtn");
    const taskInput = document.getElementById("taskInput");
    const taskTime = document.getElementById("taskTime");
    
    // Helper function to enable add task
    function enableAddTask() {
        if (addTaskBtn) {
            addTaskBtn.disabled = false;
            addTaskBtn.style.opacity = "1";
            addTaskBtn.style.cursor = "pointer";
        }
        if (taskInput) {
            taskInput.disabled = false;
            taskInput.style.background = "white";
            taskInput.style.cursor = "text";
        }
        if (taskTime) {
            taskTime.disabled = false;
            taskTime.style.background = "white";
        }
    }
    
    // Helper function to disable add task
    function disableAddTask() {
        if (addTaskBtn) {
            addTaskBtn.disabled = true;
            addTaskBtn.style.opacity = "0.5";
            addTaskBtn.style.cursor = "not-allowed";
        }
        if (taskInput) {
            taskInput.disabled = true;
            taskInput.style.background = "#f1f5f9";
            taskInput.style.cursor = "not-allowed";
        }
        if (taskTime) {
            taskTime.disabled = true;
            taskTime.style.background = "#f1f5f9";
        }
    }
    
    if (dateNote) {
        if (currentDashboardDate === today) {
            dateNote.innerHTML = "📌 Today's Tasks";
            enableAddTask();
        } else if (currentDashboardDate < today) {
            dateNote.innerHTML = "📜 Past Tasks - Cannot add new tasks";
            disableAddTask();
        } else {
            dateNote.innerHTML = "🚀 Future Tasks";
            enableAddTask();
        }
    }

    const msgBox = document.getElementById("motiveMsg");
    if (percent === 100) msgBox.innerHTML = "🏆 You're a champion! All tasks done! 🎉";
    else if (percent >= 70) msgBox.innerHTML = "🔥 Almost there! Keep crushing it!";
    else if (percent >= 40) msgBox.innerHTML = "💪 Good pace, you're doing great!";
    else msgBox.innerHTML = "✨ Start small, every task counts! You've got this.";

    let filteredTasks = tasksForDate;
    if (currentFilter === "pending") filteredTasks = tasksForDate.filter(t => !t.completed);
    if (currentFilter === "completed") filteredTasks = tasksForDate.filter(t => t.completed);

    displayTaskList(filteredTasks);
    displayUpcomingTasks(tasksForDate);
    updateAboutStats();
    updateStatistics();
}

function displayTaskList(taskArray) {
    const container = document.getElementById("taskListContainer");
    if (!container) return;
    
    const today = getLocalDate();
    
    // Past date - show message only
    if (currentDashboardDate < today) {
        container.innerHTML = `<div style="padding:40px;text-align:center;color:#7e8b9c;">📜 Past Tasks - Cannot add new tasks</div>`;
        return;
    }
    
    // No tasks for current/future date
    if (taskArray.length === 0) {
        container.innerHTML = `<div style="padding:40px;text-align:center;color:#7e8b9c;">✨ No tasks for ${currentDashboardDate}. Add a new task! ✨</div>`;
        return;
    }
    
    // Show tasks
    container.innerHTML = "";
    taskArray.forEach(task => {
        const div = document.createElement("div");
        div.className = task.completed ? "task-item completed-task" : "task-item";
        div.innerHTML = `
            <button class="important-btn ${task.important ? 'active' : ''}" data-id="${task.id}" data-date="${currentDashboardDate}">⭐</button>
            <div class="user-task">
                <input type="checkbox" ${task.completed ? "checked" : ""} data-id="${task.id}" data-date="${currentDashboardDate}" class="task-checkbox">
                <span class="task-title">${escapeHtml(task.title)}</span>
                <span class="task-time">${task.time}</span>
            </div>
            <button class="delete-btn" data-id="${task.id}" data-date="${currentDashboardDate}">🗑️</button>
        `;
        container.appendChild(div);
    });
}
function displayUpcomingTasks(tasksArray) {
    const container = document.getElementById("upcomingList");
    if (!container) return;
    const pendingTasks = tasksArray.filter(t => !t.completed);
    pendingTasks.sort((a, b) => {
        const timeToMinutes = (timeStr) => {
            let [time, modifier] = timeStr.split(' ');
            let [hours, minutes] = time.split(':');
            hours = parseInt(hours);
            if (modifier === 'PM' && hours !== 12) hours += 12;
            if (modifier === 'AM' && hours === 12) hours = 0;
            return (hours * 60) + parseInt(minutes);
        };
        return timeToMinutes(a.time) - timeToMinutes(b.time);
    });
    const upcoming = pendingTasks.slice(0, 2);
    if (upcoming.length === 0) {
        container.innerHTML = `<div class="no-upcoming">🎉 All done! No pending tasks</div>`;
        return;
    }
    container.innerHTML = upcoming.map(task => `<div class="upcoming-item"><span class="upcoming-time">⏰ ${task.time}</span><span class="upcoming-title">📌 ${escapeHtml(task.title)}</span></div>`).join('');
}

function addNewTask() {
    const input = document.getElementById("taskInput");
    const title = input.value.trim();
    const time = document.getElementById("taskTime").value;
    
    if (!title) { alert("Please enter a task!"); return; }
    
    const today = getLocalDate();
    if (currentDashboardDate < today) { 
        alert("❌ Cannot add tasks to past dates!"); 
        return; 
    }
    
    // Also check if button is disabled (extra safety)
    const addTaskBtn = document.getElementById("addTaskBtn");
    if (addTaskBtn && addTaskBtn.disabled) {
        alert("❌ Cannot add tasks to past dates!");
        return;
    }
    
    const tasksForDate = getTasksForDate(currentDashboardDate);
    tasksForDate.push({ id: Date.now(), title: title, time: formatTime(time), completed: false, important: false, date: currentDashboardDate });
    setTasksForDate(currentDashboardDate, tasksForDate);
    input.value = "";
    renderAll();
}

document.addEventListener("click", function (e) {
    const target = e.target;
    if (target.classList.contains("important-btn")) {
        const id = parseInt(target.dataset.id);
        const date = target.dataset.date || currentDashboardDate;
        const tasksForDate = getTasksForDate(date);
        const task = tasksForDate.find(t => t.id === id);
        if (task) { task.important = !task.important; setTasksForDate(date, tasksForDate); renderAll(); }
    }
    if (target.classList.contains("delete-btn")) {
        const id = parseInt(target.dataset.id);
        const date = target.dataset.date || currentDashboardDate;
        let tasksForDate = getTasksForDate(date);
        tasksForDate = tasksForDate.filter(t => t.id !== id);
        setTasksForDate(date, tasksForDate);
        renderAll();
    }
    if (target.classList.contains("task-checkbox")) {
        const id = parseInt(target.dataset.id);
        const date = target.dataset.date || currentDashboardDate;
        const tasksForDate = getTasksForDate(date);
        const task = tasksForDate.find(t => t.id === id);
        if (task) { task.completed = target.checked; setTasksForDate(date, tasksForDate); renderAll(); }
    }
});

function escapeHtml(str) {
    return str.replace(/[&<>]/g, m => m === "&" ? "&amp;" : m === "<" ? "&lt;" : "&gt;");
}

function formatTime(time24) {
    let [hour, minute] = time24.split(":");
    let period = "AM";
    let h = parseInt(hour);
    if (h >= 12) { period = "PM"; if (h > 12) h = h - 12; }
    if (h === 0) h = 12;
    return h + ":" + minute + " " + period;
}

function setDate() {
    const options = { weekday: "long", year: "numeric", month: "long", day: "numeric" };
    document.getElementById("currentDate").innerText = new Date().toLocaleDateString(undefined, options);
}

document.querySelectorAll(".filter-button").forEach(btn => {
    btn.addEventListener("click", function () {
        document.querySelectorAll(".filter-button").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        currentFilter = btn.dataset.filter;
        renderAll();
    });
});

document.getElementById("addTaskBtn")?.addEventListener("click", addNewTask);


// Task Input - Enter moves to Time Input
// ---------- ENTER KEY HANDLER ----------
const taskInputElem = document.getElementById("taskInput");
const timeInputElem = document.getElementById("taskTime");

if (taskInputElem) {
    taskInputElem.addEventListener("keypress", function (e) {
        if (e.key === "Enter") {
            e.preventDefault();
            if (timeInputElem) {
                timeInputElem.focus();
            }
        }
    });
}

if (timeInputElem) {
    timeInputElem.addEventListener("keypress", function (e) {
        if (e.key === "Enter") {
            e.preventDefault();
            addNewTask();
        }
    });
}

function renderSimpleCalendar() {
    let displayDate = currentDashboardDate ? new Date(currentDashboardDate) : new Date();
    
    const year = displayDate.getFullYear();
    const month = displayDate.getMonth();
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    document.getElementById("calendarMonthYear").innerText = `${monthNames[month]} ${year}`;
    
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const selectedDateStr = currentDashboardDate;
    
    let html = "";
    
    for (let i = 0; i < firstDay; i++) {
        html += `<div class="calendar-date other-month" style="visibility: hidden;"></div>`;
    }
    
    for (let i = 1; i <= daysInMonth; i++) {
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
        let classes = "calendar-date";
        
        if (dateStr === selectedDateStr) {
            classes += " today";
        }
        
        html += `<div class="${classes}">${i}</div>`;
    }
    
    document.getElementById("calendarDates").innerHTML = html;
    attachCalendarDateEvents();
}


function attachCalendarDateEvents() {
    const calendarDates = document.querySelectorAll('.calendar-date');
    
    calendarDates.forEach(dateEl => {
        if (dateEl._clickHandler) {
            dateEl.removeEventListener('click', dateEl._clickHandler);
        }
        
        const handler = () => {
            if (!dateEl.innerText || dateEl.innerText === '') return;
            if (dateEl.classList.contains('other-month')) return;
            
            const selectedDay = parseInt(dateEl.innerText);
            const calendarMonthYear = document.getElementById("calendarMonthYear").innerText;
            const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
            
            let month = monthNames.findIndex(m => calendarMonthYear.startsWith(m));
            let year = parseInt(calendarMonthYear.split(' ')[1]);
            
            if (isNaN(month) || month === -1) {
                const now = new Date();
                month = now.getMonth();
                year = now.getFullYear();
            }
            
            const selectedDateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(selectedDay).padStart(2, '0')}`;
            
            console.log("Calendar clicked - Date:", selectedDateStr);
            
            const dashboardPickerEl = document.getElementById("dashboardDatePicker");
            if (dashboardPickerEl) {
                dashboardPickerEl.value = selectedDateStr;
                currentDashboardDate = selectedDateStr;
            }
            
            document.querySelectorAll('.calendar-date').forEach(el => el.classList.remove('today'));
            dateEl.classList.add('today');
            
            renderAll();
        };
        
        dateEl._clickHandler = handler;
        dateEl.addEventListener('click', handler);
    });
}

// Sync Dashboard Date Picker with Simple Calendar
function syncCalendarWithDatePicker(dateStr) {
    // Update dashboard date picker value
    if (dashboardPicker) {
        dashboardPicker.value = dateStr;
        currentDashboardDate = dateStr;
    }
    
    // Update simple calendar highlight
    const calendarDates = document.querySelectorAll('.calendar-date');
    calendarDates.forEach(el => el.classList.remove('today'));
    
    const selectedDay = parseInt(dateStr.split('-')[2]);
    calendarDates.forEach(el => {
        if (parseInt(el.innerText) === selectedDay && !el.classList.contains('other-month')) {
            el.classList.add('today');
        }
    });
    
    // Reload tasks for selected date
    renderAll();
}

// NAVIGATION
function switchPage(pageId) {
    document.querySelectorAll('.page-content').forEach(page => page.classList.remove('active-page'));
    const selectedPage = document.getElementById(pageId);
    if (selectedPage) selectedPage.classList.add('active-page');
    document.querySelectorAll('.nav-menu li').forEach(li => li.classList.remove('active'));
}

function getPageTitle(pageId) {
    const titles = { 'pageDashboard': 'Dashboard', 'pageTasks': 'Tasks', 'pageCalendar': 'Calendar', 'pageStatistics': 'Statistics', 'pageSettings': 'Settings', 'pageAbout': 'About' };
    return titles[pageId] || 'Dashboard';
}

document.querySelectorAll('.nav-menu li').forEach((li, index) => {
    li.addEventListener('click', () => {
        const pages = ['pageDashboard', 'pageTasks', 'pageCalendar', 'pageStatistics', 'pageSettings', 'pageAbout'];
        switchPage(pages[index]);
        document.querySelectorAll('.nav-menu li').forEach(l => l.classList.remove('active'));
        li.classList.add('active');
    });
});

// SPECIAL TASKS
let currentSpecialCategory = null;

function updateSpecialTaskCounts() {
    const categories = getSpecialCategoriesForDate(currentSpecialDate);
    for (let catId in categories) {
        const countElem = document.getElementById(`${catId}TaskCount`);
        if (countElem) countElem.innerText = `${categories[catId].tasks.filter(t => !t.completed).length} Tasks`;
    }
}

function renderSpecialCategoryTasks() {
    const container = document.getElementById("categoryTasksList");
    if (!container || !currentSpecialCategory) return;
    const categories = getSpecialCategoriesForDate(currentSpecialDate);
    const category = categories[currentSpecialCategory];
    if (!category) return;
    if (category.tasks.length === 0) {
        container.innerHTML = `<div style="padding:40px;text-align:center;color:#7e8b9c;">✨ No tasks in ${category.name} for ${currentSpecialDate}. Add one! ✨</div>`;
        return;
    }
    container.innerHTML = "";
    category.tasks.forEach((task, idx) => {
        const div = document.createElement("div");
        div.className = task.completed ? "task-item completed-task" : "task-item";
        div.innerHTML = `
            <div class="user-task">
                <input type="checkbox" ${task.completed ? "checked" : ""} data-category="${currentSpecialCategory}" data-task-index="${idx}" class="special-category-checkbox">
                <span class="task-title">${escapeHtml(task.title)}</span>
                <span class="task-time">${task.time}</span>
            </div>
            <button class="delete-special-task-btn" data-category="${currentSpecialCategory}" data-task-index="${idx}">🗑️</button>
        `;
        container.appendChild(div);
    });
}

function addSpecialCategoryTask() {
    const input = document.getElementById("specialTaskInput");
    const title = input.value.trim();
    const time = document.getElementById("specialTaskTime").value;
    if (!title || !currentSpecialCategory) { alert("Please enter a task!"); return; }
    const today = getLocalDate();
    if (currentSpecialDate < today) { alert("❌ Cannot add tasks to past dates!"); return; }
    const categories = getSpecialCategoriesForDate(currentSpecialDate);
    categories[currentSpecialCategory].tasks.push({ id: Date.now(), title: title, time: formatTime(time), completed: false, date: currentSpecialDate });
    saveTasksByDate();
    updateSpecialTaskCounts();
    renderSpecialCategoryTasks();
    input.value = "";
    updateStatistics();
}

function deleteSpecialCategory(catId) {
    const defaultCats = ['gym', 'study', 'work', 'personal', 'other', 'misc'];
    if (defaultCats.includes(catId)) { alert("Default categories cannot be deleted!"); return; }
    if (confirm(`Delete this category?`)) {
        const categories = getSpecialCategoriesForDate(currentSpecialDate);
        delete categories[catId];
        saveTasksByDate();
        const card = document.querySelector(`.category-card[data-category="${catId}"]`);
        if (card) card.remove();
        if (currentSpecialCategory === catId) {
            document.getElementById("categoryTasksPanel").style.display = "none";
            document.querySelector(".categories-grid").style.display = "grid";
            document.querySelector(".add-category-container").style.display = "block";
            currentSpecialCategory = null;
        }
        updateSpecialTaskCounts();
        updateStatistics();
    }
}

function addNewSpecialCategory() {
    const catName = prompt("Enter new category name:", "My Category");
    if (!catName || catName.trim() === "") return;
    const catId = catName.toLowerCase().replace(/\s+/g, '_') + Date.now();
    const categories = getSpecialCategoriesForDate(currentSpecialDate);
    categories[catId] = { name: catName, icon: "📌", tasks: [] };
    saveTasksByDate();
    renderCategoriesGrid();
    attachSpecialCategoryEvents();
    updateSpecialTaskCounts();
    updateStatistics();
}

function renderCategoriesGrid() {
    const grid = document.getElementById("categoriesGrid");
    if (!grid) return;
    const categories = getSpecialCategoriesForDate(currentSpecialDate);
    grid.innerHTML = "";
    for (let catId in categories) {
        const cat = categories[catId];
        const pendingCount = cat.tasks.filter(t => !t.completed).length;
        const card = document.createElement("div");
        card.className = "category-card";
        card.setAttribute("data-category", catId);
        card.innerHTML = `
            <div class="category-left"><div class="category-icon">${cat.icon}</div><div class="category-info"><h3>${escapeHtml(cat.name)}</h3><p class="task-count" id="${catId}TaskCount">${pendingCount} Tasks</p></div></div>
            <button class="delete-category-btn" data-category="${catId}">🗑️</button>
        `;
        grid.appendChild(card);
    }
}

function attachSpecialCategoryEvents() {
    document.querySelectorAll(".category-card").forEach(card => {
        card.removeEventListener("click", card._listener);
        const handler = (e) => {
            if (e.target.classList.contains("delete-category-btn")) {
                e.stopPropagation();
                deleteSpecialCategory(card.dataset.category);
                return;
            }
            currentSpecialCategory = card.dataset.category;
            const categories = getSpecialCategoriesForDate(currentSpecialDate);
            const catName = categories[currentSpecialCategory]?.name || "Tasks";
            document.getElementById("selectedCategoryTitle").innerText = `${catName} Tasks (${currentSpecialDate})`;
            document.getElementById("categoryTasksPanel").style.display = "block";
            document.getElementById("categoriesGrid").style.display = "none";
            document.querySelector(".add-category-container").style.display = "none";
            renderSpecialCategoryTasks();
        };
        card._listener = handler;
        card.addEventListener("click", handler);
    });
}

document.getElementById("backToCategoriesBtn")?.addEventListener("click", () => {
    document.getElementById("categoryTasksPanel").style.display = "none";
    document.getElementById("categoriesGrid").style.display = "grid";
    document.querySelector(".add-category-container").style.display = "block";
    currentSpecialCategory = null;
});

document.getElementById("addSpecialTaskBtn")?.addEventListener("click", addSpecialCategoryTask);
document.getElementById("addNewCategoryBtn")?.addEventListener("click", addNewSpecialCategory);

document.addEventListener("click", (e) => {
    if (e.target.classList.contains("special-category-checkbox")) {
        const category = e.target.dataset.category;
        const idx = parseInt(e.target.dataset.taskIndex);
        const categories = getSpecialCategoriesForDate(currentSpecialDate);
        if (categories[category] && categories[category].tasks[idx]) {
            categories[category].tasks[idx].completed = e.target.checked;
            saveTasksByDate();
            updateSpecialTaskCounts();
            renderSpecialCategoryTasks();
            updateStatistics();
        }
    }

    if (e.target.classList.contains("delete-special-task-btn")) {
        const category = e.target.dataset.category;
        const idx = parseInt(e.target.dataset.taskIndex);
        const categories = getSpecialCategoriesForDate(currentSpecialDate);
        if (categories[category]) {
            categories[category].tasks.splice(idx, 1);
            saveTasksByDate();
            updateSpecialTaskCounts();
            renderSpecialCategoryTasks();
            updateStatistics();
        }
    }
});

document.getElementById("specialTaskInput")?.addEventListener("keypress", (e) => { if (e.key === "Enter") addSpecialCategoryTask(); });

// DATE PICKERS
// DASHBOARD DATE PICKER
// DASHBOARD DATE PICKER
// DASHBOARD DATE PICKER
const dashboardPicker = document.getElementById("dashboardDatePicker");
if (dashboardPicker) {
    dashboardPicker.value = currentDashboardDate;
    dashboardPicker.addEventListener("change", (e) => {
        currentDashboardDate = e.target.value;
        renderAll();  // This will re-evaluate button state
        renderSimpleCalendar();
    });
}


const specialPicker = document.getElementById("specialDatePicker");
if (specialPicker) {
    specialPicker.value = currentSpecialDate;
    specialPicker.addEventListener("change", (e) => {
        currentSpecialDate = e.target.value;
        renderCategoriesGrid();
        attachSpecialCategoryEvents();
        updateSpecialTaskCounts();
        updateStatistics();
        document.getElementById("categoryTasksPanel").style.display = "none";
        document.getElementById("categoriesGrid").style.display = "grid";
        document.querySelector(".add-category-container").style.display = "block";
        currentSpecialCategory = null;
        const specialDateNote = document.getElementById("specialDateNote");
        if (specialDateNote) {
            const today = getLocalDate();
            if (currentSpecialDate === today) specialDateNote.innerHTML = "📌 Today's Tasks";
            else if (currentSpecialDate < today) specialDateNote.innerHTML = "⚠️ Past Date - Cannot add tasks";
            else specialDateNote.innerHTML = "🚀 Future Tasks";
        }
    });
}

const specialDateNote = document.getElementById("specialDateNote");
if (specialDateNote) {
    const today = getLocalDate();
    if (currentSpecialDate === today) specialDateNote.innerHTML = "📌 Today's Tasks";
    else if (currentSpecialDate < today) specialDateNote.innerHTML = "⚠️ Past Date - Cannot add tasks";
    else specialDateNote.innerHTML = "🚀 Future Tasks";
}

const statsPicker = document.getElementById("statsDatePicker");
if (statsPicker) {
    statsPicker.value = getLocalDate();
    statsPicker.addEventListener("change", (e) => {
        statsSelectedDate = e.target.value;
        updateStatistics();
    });
}

// DARK MODE
const darkModePreference = localStorage.getItem("taskflow_dark_mode");
if (darkModePreference === "enabled") {
    document.body.classList.add("dark-mode");
    const darkModeToggle = document.getElementById("darkModeToggle");
    if (darkModeToggle) darkModeToggle.checked = true;
}

function initDarkModeToggle() {
    const darkModeToggle = document.getElementById("darkModeToggle");
    if (!darkModeToggle) return;
    darkModeToggle.addEventListener("change", function () {
        if (this.checked) {
            document.body.classList.add("dark-mode");
            localStorage.setItem("taskflow_dark_mode", "enabled");
        } else {
            document.body.classList.remove("dark-mode");
            localStorage.setItem("taskflow_dark_mode", "disabled");
        }
    });
}


// ========================================
// TASK REMINDER / ALARM SYSTEM
// ========================================

let reminderInterval = null;
let notifiedTasks = new Set(); // Track already notified tasks

// Request notification permission on page load
function requestNotificationPermission() {
    if ("Notification" in window) {
        Notification.requestPermission().then(permission => {
            console.log("Notification permission:", permission);
        });
    }
}


// Format time for comparison (HH:MM AM/PM)
function formatTimeForComparison(date) {
    let hours = date.getHours();
    let minutes = date.getMinutes();
    let period = "AM";

    if (hours >= 12) {
        period = "PM";
        if (hours > 12) hours -= 12;
    }
    if (hours === 0) hours = 12;

    const mins = minutes < 10 ? "0" + minutes : minutes;
    return `${hours}:${mins} ${period}`;
}

// Send browser notification
function sendNotification(task) {
    if (!("Notification" in window)) {
        console.log("Browser doesn't support notifications");
        return;
    }

    if (Notification.permission === "granted") {
        const notification = new Notification("⏰ Task Reminder", {
            body: `"${task.title}" is due now!`,
            icon: "https://cdn-icons-png.flaticon.com/512/190/190411.png",
            badge: "https://cdn-icons-png.flaticon.com/512/190/190411.png",
            tag: `task-${task.id}`,
            requireInteraction: true,
            silent: false
        });

        // Optional: Play a sound
        playNotificationSound();

        // When notification is clicked
        notification.onclick = function () {
            window.focus();
            // Highlight the task in UI
            highlightTask(task.id);
            notification.close();
        };

        // Auto close after 10 seconds
        setTimeout(() => notification.close(), 10000);

    } else if (Notification.permission !== "denied") {
        Notification.requestPermission().then(permission => {
            if (permission === "granted") {
                sendNotification(task);
            }
        });
    }
}



function isSameMinute(taskTime, now) {
    let [time, modifier] = taskTime.split(' ');
    let [hours, minutes] = time.split(':');

    let taskHour = parseInt(hours);
    let taskMinute = parseInt(minutes);

    if (modifier === 'PM' && taskHour !== 12) taskHour += 12;
    if (modifier === 'AM' && taskHour === 12) taskHour = 0;

    return (
        taskHour === now.getHours() &&
        taskMinute === now.getMinutes()
    );
}

// Highlight task when notification is clicked
function highlightTask(taskId) {
    const taskElement = document.querySelector(`.important-btn[data-id="${taskId}"]`)?.closest('.task-item');
    if (taskElement) {
        taskElement.style.backgroundColor = "#fef3c7";
        taskElement.style.transition = "background 0.5s";
        setTimeout(() => {
            taskElement.style.backgroundColor = "";
        }, 2000);
    }
}



// ========================================
// REMINDER TEST & FIX
// ========================================

// Force check reminder every 30 seconds (more reliable)
function startReminderChecker() {
    if (reminderInterval) clearInterval(reminderInterval);

    // Check every 30 seconds instead of 60
    reminderInterval = setInterval(() => {
        checkTaskReminders();
        console.log("Checking reminders...");
    }, 30000);

    // Also check immediately on page load
    setTimeout(() => checkTaskReminders(), 3000);
}

// Add manual test function (for debugging)
function testReminder() {
    const today = getLocalDate();
    const tasksForDate = getTasksForDate(today);
    console.log("Tasks for today:", tasksForDate);
    tasksForDate.forEach(task => {
        console.log(`Task: ${task.title}, Time: ${task.time}, Completed: ${task.completed}`);
    });
    checkTaskReminders();
}

// Expose to console for testing
window.testReminder = testReminder;


// ========================================
// FIX: ENABLE SOUND ON USER CLICK
// ========================================

let audioEnabled = false;

// Function to play test sound and enable audio
function enableAudio() {
    if (audioEnabled) return;

    try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.frequency.value = 440;
        gain.gain.value = 0.1;
        osc.start();
        osc.stop(ctx.currentTime + 0.1);
        ctx.resume();
        audioEnabled = true;
        console.log("✅ Sound enabled!");
    } catch (e) {
        console.log("Audio error:", e);
    }
}

// Enable sound when user clicks anywhere on page
document.body.addEventListener('click', function firstClick() {
    enableAudio();
    document.body.removeEventListener('click', firstClick);
    console.log("🔊 Sound ready! Notifications will now play sound.");
});

// Also enable when user taps on mobile
document.body.addEventListener('touchstart', function firstTouch() {
    enableAudio();
    document.body.removeEventListener('touchstart', firstTouch);
});


// ========================================
// CALENDAR PAGE - GOAL TRACKER
// ========================================

let currentCalendarYear = new Date().getFullYear();
let currentCalendarMonth = new Date().getMonth();
let selectedCalendarDate = null;
let calendarEvents = [];

// Load calendar events
function loadCalendarEvents() {
    const stored = localStorage.getItem("taskflow_calendar_events_v2");
    if (stored) {
        calendarEvents = JSON.parse(stored);
    } else {
        calendarEvents = [];
    }
}

// Save calendar events
function saveCalendarEvents() {
    localStorage.setItem("taskflow_calendar_events_v2", JSON.stringify(calendarEvents));
}

// Get events for specific date
function getEventsForDate(dateStr) {
    return calendarEvents.filter(event => event.date === dateStr);
}

// Add event to calendar
function addCalendarEvent() {
    if (!selectedCalendarDate) {
        alert("Please select a date first!");
        return;
    }

    const input = document.getElementById("calendarEventInput");
    const title = input.value.trim();

    if (!title) {
        alert("Please enter an event/goal!");
        return;
    }

    calendarEvents.push({
        id: Date.now(),
        date: selectedCalendarDate,
        title: title,
        completed: false,
        createdAt: new Date().toISOString()
    });

    saveCalendarEvents();
    input.value = "";
    renderCalendarDays();
    renderEventsForDate(selectedCalendarDate);

    // Show success indicator
    showCalendarToast("✅ Goal added!");
}

// Delete event
function deleteCalendarEvent(eventId) {
    calendarEvents = calendarEvents.filter(e => e.id !== eventId);
    saveCalendarEvents();
    renderCalendarDays();
    if (selectedCalendarDate) {
        renderEventsForDate(selectedCalendarDate);
    }
    showCalendarToast("🗑️ Event deleted");
}

// Toggle event completion
function toggleCalendarEventComplete(eventId) {
    const event = calendarEvents.find(e => e.id === eventId);
    if (event) {
        event.completed = !event.completed;
        saveCalendarEvents();
        renderEventsForDate(selectedCalendarDate);

        if (event.completed) {
            showCalendarToast(`🎉 Congratulations! "${event.title}" completed!`);
            // Check if all events for this date are completed
            const eventsForDate = getEventsForDate(event.date);
            const allCompleted = eventsForDate.every(e => e.completed === true);
            if (allCompleted && eventsForDate.length > 0) {
                showCalendarToast(`🏆 Amazing! You achieved all goals for ${event.date}!`);
            }
        }
    }
}

// Render calendar days
function renderCalendarDays() {
    const monthYearElem = document.getElementById("calendarDisplayMonth");
    const daysGridElem = document.getElementById("calendarDaysGrid");

    if (!monthYearElem || !daysGridElem) return;

    const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    monthYearElem.innerText = `${monthNames[currentCalendarMonth]} ${currentCalendarYear}`;

    const firstDay = new Date(currentCalendarYear, currentCalendarMonth, 1).getDay();
    const daysInMonth = new Date(currentCalendarYear, currentCalendarMonth + 1, 0).getDate();
    const prevMonthDays = new Date(currentCalendarYear, currentCalendarMonth, 0).getDate();

    // Use selected date for highlighting (not today)
    const selectedDateStr = selectedCalendarDate;

    let calendarHTML = "";

    // Previous month days
    for (let i = firstDay - 1; i >= 0; i--) {
        const dayNum = prevMonthDays - i;
        const dateStr = `${currentCalendarYear}-${String(currentCalendarMonth).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
        let classes = "calendar-day-cell other-month";
        if (selectedDateStr === dateStr) {
            classes += " selected";
        }
        calendarHTML += `<div class="${classes}" data-date="${dateStr}">${dayNum}</div>`;
    }

    // Current month days
    for (let i = 1; i <= daysInMonth; i++) {
        const dateStr = `${currentCalendarYear}-${String(currentCalendarMonth + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
        let classes = "calendar-day-cell";
        
        // Check if this date has events
        const eventsForDate = getEventsForDate(dateStr);
        if (eventsForDate.length > 0) {
            classes += " has-event";
        }
        
        // Highlight only selected date (not today)
        if (selectedDateStr === dateStr) {
            classes += " selected";
        }
        
        calendarHTML += `<div class="${classes}" data-date="${dateStr}">${i}</div>`;
    }

    // Next month days (to fill 42 cells)
    const totalCells = 42;
    const currentCells = firstDay + daysInMonth;
    const nextMonthDays = totalCells - currentCells;

    for (let i = 1; i <= nextMonthDays; i++) {
        const dateStr = `${currentCalendarYear}-${String(currentCalendarMonth + 2).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
        calendarHTML += `<div class="calendar-day-cell other-month" data-date="${dateStr}">${i}</div>`;
    }

    daysGridElem.innerHTML = calendarHTML;

    // Add click event listeners to day cells
    document.querySelectorAll('.calendar-day-cell[data-date]').forEach(cell => {
        const dateStr = cell.dataset.date;
        if (dateStr && !cell.classList.contains('other-month')) {
            // Remove old listener to avoid duplicates
            if (cell._clickHandler) {
                cell.removeEventListener('click', cell._clickHandler);
            }
            
            const handler = () => {
                selectedCalendarDate = dateStr;
                renderEventsForDate(dateStr);
                renderCalendarDays(); // Re-render to update highlight
                
                // Format date for display
                const [year, month, day] = dateStr.split('-');
                const dateObj = new Date(year, month - 1, day);
                const formattedDate = dateObj.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
                document.getElementById("selectedEventDate").innerText = `📅 Events for ${formattedDate}`;
                document.getElementById("eventPanel").style.display = "block";
                
                // Scroll to event panel
                document.getElementById("eventPanel").scrollIntoView({ behavior: 'smooth' });
            };
            
            cell._clickHandler = handler;
            cell.addEventListener('click', handler);
        }
    });
}

// Render events for selected date
function renderEventsForDate(dateStr) {
    const container = document.getElementById("calendarEventsList");
    if (!container) return;

    const events = getEventsForDate(dateStr);

    if (events.length === 0) {
        container.innerHTML = `<div class="no-events-msg">✨ No goals for this date. Add your first goal!</div>`;
        return;
    }

    container.innerHTML = "";
    events.forEach(event => {
        const div = document.createElement("div");
        div.className = "calendar-event-item";
        div.innerHTML = `
            <div class="event-info">
                <input type="checkbox" class="event-checkbox" data-id="${event.id}" ${event.completed ? 'checked' : ''}>
                <span class="event-title-text ${event.completed ? 'completed' : ''}">${escapeHtml(event.title)}</span>
            </div>
            <button class="event-delete-btn" data-id="${event.id}">🗑️</button>
        `;
        container.appendChild(div);
    });

    // Add event listeners
    document.querySelectorAll('.event-checkbox').forEach(cb => {
        cb.addEventListener('change', (e) => {
            e.stopPropagation();
            toggleCalendarEventComplete(parseInt(cb.dataset.id));
        });
    });

    document.querySelectorAll('.event-delete-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            deleteCalendarEvent(parseInt(btn.dataset.id));
        });
    });
}

// Check for today's events and send notification
function checkTodayCalendarEvents() {
    const today = getLocalDate();
    const todayEvents = getEventsForDate(today);
    const pendingEvents = todayEvents.filter(e => !e.completed);

    if (pendingEvents.length > 0 && Notification.permission === "granted") {
        const notifiedKey = `calendar_today_notified_${today}`;
        if (!localStorage.getItem(notifiedKey)) {
            const eventTitles = pendingEvents.map(e => e.title).join(", ");
            const notification = new Notification("📅 Today's Goals", {
                body: `You have ${pendingEvents.length} goal(s) today: ${eventTitles}. Stay focused!`,
                icon: "https://cdn-icons-png.flaticon.com/512/190/190411.png",
                requireInteraction: false
            });
            localStorage.setItem(notifiedKey, "true");
        }
    }
}

// Simple toast message
function showCalendarToast(message) {
    // Create temporary toast
    const toast = document.createElement("div");
    toast.innerText = message;
    toast.style.position = "fixed";
    toast.style.bottom = "20px";
    toast.style.right = "20px";
    toast.style.backgroundColor = "#2c6e9e";
    toast.style.color = "white";
    toast.style.padding = "12px 20px";
    toast.style.borderRadius = "40px";
    toast.style.fontSize = "13px";
    toast.style.zIndex = "9999";
    toast.style.boxShadow = "0 4px 12px rgba(0,0,0,0.15)";
    document.body.appendChild(toast);

    setTimeout(() => {
        toast.remove();
    }, 2000);
}

// Calendar navigation
document.getElementById("calendarPrevBtn")?.addEventListener("click", () => {
    currentCalendarMonth--;
    if (currentCalendarMonth < 0) {
        currentCalendarMonth = 11;
        currentCalendarYear--;
    }
    renderCalendarDays();
    document.getElementById("eventPanel").style.display = "none";
    selectedCalendarDate = null;
});

document.getElementById("calendarNextBtn")?.addEventListener("click", () => {
    currentCalendarMonth++;
    if (currentCalendarMonth > 11) {
        currentCalendarMonth = 0;
        currentCalendarYear++;
    }
    renderCalendarDays();
    document.getElementById("eventPanel").style.display = "none";
    selectedCalendarDate = null;
});

document.getElementById("closeEventPanel")?.addEventListener("click", () => {
    document.getElementById("eventPanel").style.display = "none";
    selectedCalendarDate = null;
});

document.getElementById("addCalendarEventBtn")?.addEventListener("click", addCalendarEvent);

document.getElementById("calendarEventInput")?.addEventListener("keypress", (e) => {
    if (e.key === "Enter") addCalendarEvent();
});

// Initialize calendar page
function initCalendarPage() {
    loadCalendarEvents();
    renderCalendarDays();
    checkTodayCalendarEvents();
}



// Update About page stats
function updateAboutStats() {
    // Calculate total completed tasks (all dates)
    let totalCompleted = 0;
    let totalTasks = 0;

    for (let date in allTasksByDate) {
        const tasks = allTasksByDate[date];
        totalTasks += tasks.length;
        totalCompleted += tasks.filter(t => t.completed).length;
    }

    // Calculate streak (simplified - days with at least one completed task)
    const today = getLocalDate();
    let streak = 0;
    let checkDate = new Date();

    for (let i = 0; i < 30; i++) {
        const dateStr = checkDate.toISOString().split('T')[0];
        const tasks = getTasksForDate(dateStr);
        const hasCompleted = tasks.some(t => t.completed);

        if (hasCompleted) {
            streak++;
        } else {
            break;
        }
        checkDate.setDate(checkDate.getDate() - 1);
    }

    const successRate = totalTasks > 0 ? Math.round((totalCompleted / totalTasks) * 100) : 0;

    const totalTasksElem = document.getElementById("aboutTotalTasks");
    const streakElem = document.getElementById("aboutStreak");
    const successRateElem = document.getElementById("aboutSuccessRate");

    if (totalTasksElem) totalTasksElem.innerText = totalCompleted;
    if (streakElem) streakElem.innerText = streak;
    if (successRateElem) successRateElem.innerText = successRate;
}

// Quotes array
const quotes = [
    { text: "The secret of getting ahead is getting started.", author: "Mark Twain" },
    { text: "Small steps every day lead to big achievements.", author: "Unknown" },
    { text: "You didn't come this far to only come this far.", author: "Unknown" },
    { text: "The future depends on what you do today.", author: "Mahatma Gandhi" },
    { text: "Don't watch the clock; do what it does. Keep going.", author: "Sam Levenson" },
    { text: "Believe you can and you're halfway there.", author: "Theodore Roosevelt" },
    { text: "Success is the sum of small efforts, repeated day in and day out.", author: "Robert Collier" },
    { text: "Your only limit is your mind.", author: "Unknown" }
];

function setDailyQuote() {
    const today = getLocalDate();
    const quoteIndex = parseInt(today.replace(/-/g, '')) % quotes.length;
    const quote = quotes[quoteIndex];
    const quoteElem = document.getElementById("dailyQuote");
    if (quoteElem) {
        quoteElem.innerHTML = `"${quote.text}"`;
        const quoteAuthor = document.querySelector(".quote-box span");
        if (quoteAuthor) quoteAuthor.innerHTML = `- ${quote.author}`;
    }
}


// ========================================
// STATISTICS PAGE - 7 DAYS BASED
// ========================================

let statsSelectedDate = getLocalDate();

function updateStatistics() {
    const endDate = new Date(statsSelectedDate);
    const startDate = new Date(endDate);
    startDate.setDate(endDate.getDate() - 6); // Last 7 days including end date
    
    const startDateStr = startDate.toISOString().split('T')[0];
    const endDateStr = endDate.toISOString().split('T')[0];
    
    let totalCompleted = 0;
    let totalTasks = 0;
    let dailyCompleted = {};
    let categoryCompleted = {
        gym: 0, study: 0, work: 0, personal: 0, other: 0, misc: 0
    };
    let categoryTotal = {
        gym: 0, study: 0, work: 0, personal: 0, other: 0, misc: 0
    };
    
    // Loop through last 7 days
    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
        const dateStr = d.toISOString().split('T')[0];
        const tasks = getTasksForDate(dateStr);
        const completed = tasks.filter(t => t.completed).length;
        totalTasks += tasks.length;
        totalCompleted += completed;
        
        if (completed > 0) {
            dailyCompleted[dateStr] = completed;
        }
        
        // Category stats from special tasks
        const categories = getSpecialCategoriesForDate(dateStr);
        for (let catId in categories) {
            if (categoryTotal[catId] !== undefined) {
                categoryTotal[catId] += categories[catId].tasks.length;
                categoryCompleted[catId] += categories[catId].tasks.filter(t => t.completed).length;
            }
        }
    }
    
    // Calculate streak (consecutive days with at least one task)
    let currentStreak = 0;
    let longestStreak = 0;
    let tempStreak = 0;
    let checkDate = new Date(endDate);
    
    for (let i = 0; i < 30; i++) {
        const dateStr = checkDate.toISOString().split('T')[0];
        const hasCompleted = dailyCompleted[dateStr] > 0;
        
        if (hasCompleted) {
            tempStreak++;
            if (tempStreak > longestStreak) longestStreak = tempStreak;
        } else {
            if (i === 0) currentStreak = 0;
            tempStreak = 0;
        }
        checkDate.setDate(checkDate.getDate() - 1);
    }
    currentStreak = tempStreak;
    
    // Completion rate
    const completionRate = totalTasks > 0 ? Math.round((totalCompleted / totalTasks) * 100) : 0;
    
    // Update DOM
    document.getElementById("statTotalCompleted").innerText = totalCompleted;
    document.getElementById("statCompletionRate").innerText = completionRate + "%";
    document.getElementById("statCurrentStreak").innerText = currentStreak;
    document.getElementById("statLongestStreak").innerText = longestStreak;
    
    // Update weekly chart
    updateWeeklyChart(startDate, endDate);
    
    // Update category stats
    updateCategoryStats7Days(categoryCompleted, categoryTotal);
    
    // Update motivation message
    updateMotivationMessage(completionRate, currentStreak);
}

function updateWeeklyChart(startDate, endDate) {
    const container = document.getElementById("weeklyChart");
    if (!container) return;
    
    const days = [];
    let maxCompleted = 1;
    
    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
        const dateStr = d.toISOString().split('T')[0];
        const tasks = getTasksForDate(dateStr);
        const completed = tasks.filter(t => t.completed).length;
        const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
        const monthDay = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        days.push({ name: dayName, date: monthDay, completed: completed, fullDate: dateStr });
        if (completed > maxCompleted) maxCompleted = completed;
    }
    
    maxCompleted = maxCompleted || 1;
    container.innerHTML = "";
    
    days.forEach(day => {
        const height = (day.completed / maxCompleted) * 100;
        const barHeight = Math.max(height, 4);
        
        const barItem = document.createElement("div");
        barItem.className = "chart-bar-item";
        barItem.innerHTML = `
            <div class="chart-bar" style="height: ${barHeight}px; background: #2c6e9e;"></div>
            <div class="chart-bar-value">${day.completed}</div>
            <div class="chart-bar-label">${day.name}<br><small>${day.date}</small></div>
        `;
        container.appendChild(barItem);
    });
}

function updateCategoryStats7Days(categoryCompleted, categoryTotal) {
    const container = document.getElementById("categoryStatsList");
    if (!container) return;
    
    const categoryList = [
        { id: 'gym', name: 'Gym', icon: '💪' },
        { id: 'study', name: 'Study', icon: '📚' },
        { id: 'work', name: 'Work', icon: '💼' },
        { id: 'personal', name: 'Personal', icon: '🧘' },
        { id: 'other', name: 'Other', icon: '📌' },
        { id: 'misc', name: 'Miscellaneous', icon: '🎯' }
    ];
    
    const categoryStats = [];
    
    categoryList.forEach(cat => {
        const total = categoryTotal[cat.id] || 0;
        const completed = categoryCompleted[cat.id] || 0;
        const rate = total > 0 ? Math.round((completed / total) * 100) : 0;
        categoryStats.push({
            id: cat.id,
            name: cat.name,
            icon: cat.icon,
            completed: completed,
            total: total,
            rate: rate
        });
    });
    
    // Sort by completion rate (highest first)
    categoryStats.sort((a, b) => b.rate - a.rate);
    
    if (categoryStats.every(cat => cat.total === 0)) {
        container.innerHTML = `<p style="text-align:center;padding:20px;">📊 No category tasks in last 7 days</p>`;
        return;
    }
    
    container.innerHTML = "";
    categoryStats.forEach(cat => {
        const div = document.createElement("div");
        div.className = "category-stat-item";
        div.innerHTML = `
            <div class="category-stat-icon">${cat.icon}</div>
            <div class="category-stat-info">
                <div class="category-stat-name">${cat.name}</div>
                <div class="category-stat-bar-container">
                    <div class="category-stat-bar" style="width: ${cat.rate}%"></div>
                </div>
            </div>
            <div class="category-stat-count">${cat.completed}/${cat.total}</div>
        `;
        container.appendChild(div);
    });
}

function updateMotivationMessage(rate, streak) {
    const msgBox = document.getElementById("statMotivation");
    if (!msgBox) return;

    let message = "";
    if (rate >= 80) {
        message = "🏆 Outstanding! You're a productivity champion! Keep crushing your goals!";
    } else if (rate >= 60) {
        message = "🔥 Great progress! You're on fire! Stay consistent!";
    } else if (rate >= 40) {
        message = "💪 Good pace! Every completed task brings you closer to your dreams!";
    } else if (rate >= 20) {
        message = "🌱 Every journey begins with a single step. Keep adding tasks and building momentum!";
    } else {
        message = "✨ Start small, dream big. Add your first task today and begin your achievement journey!";
    }

    if (streak >= 7) {
        message += " 🎉 Amazing " + streak + "-day streak! You're unstoppable!";
    } else if (streak >= 3) {
        message += " 💪 " + streak + "-day streak! Keep the momentum going!";
    }

    msgBox.innerHTML = `<p>💡 ${message}</p>`;
}


// ========================================
// SETTINGS PAGE - FULL FEATURES
// ========================================

// Accent Color Change
function initAccentColor() {
    const savedColor = localStorage.getItem("taskflow_accent_color") || "blue";
    document.body.setAttribute("data-accent", savedColor);

    document.querySelectorAll(".color-option").forEach(btn => {
        btn.addEventListener("click", () => {
            const color = btn.dataset.color;
            document.body.setAttribute("data-accent", color);
            localStorage.setItem("taskflow_accent_color", color);

            document.querySelectorAll(".color-option").forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
        });
    });
}

// Font Size Change
function initFontSize() {
    const savedSize = localStorage.getItem("taskflow_font_size") || "medium";
    document.body.setAttribute("data-font-size", savedSize);

    document.querySelectorAll(".font-option").forEach(btn => {
        btn.addEventListener("click", () => {
            const size = btn.dataset.size;
            document.body.setAttribute("data-font-size", size);
            localStorage.setItem("taskflow_font_size", size);

            document.querySelectorAll(".font-option").forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
        });
    });
}

// Notification Settings
let notificationEnabled = true;
let reminderTime = "ontime";
let soundEnabled = true;

function loadNotificationSettings() {
    const saved = localStorage.getItem("taskflow_notification_enabled");
    notificationEnabled = saved === null ? true : saved === "true";
    const notificationToggle = document.getElementById("notificationToggle");
    if (notificationToggle) notificationToggle.checked = notificationEnabled;

    const savedTime = localStorage.getItem("taskflow_reminder_time");
    reminderTime = savedTime || "ontime";
    const reminderSelect = document.getElementById("reminderTimeSelect");
    if (reminderSelect) reminderSelect.value = reminderTime;

    const savedSound = localStorage.getItem("taskflow_sound_enabled");
    soundEnabled = savedSound === null ? true : savedSound === "true";
    const soundToggle = document.getElementById("soundToggle");
    if (soundToggle) soundToggle.checked = soundEnabled;
}

function saveNotificationSettings() {
    localStorage.setItem("taskflow_notification_enabled", notificationEnabled);
    localStorage.setItem("taskflow_reminder_time", reminderTime);
    localStorage.setItem("taskflow_sound_enabled", soundEnabled);
}

// Modified reminder check with reminder time setting
function isTimeToRemind(taskTime, now) {
    if (reminderTime === "ontime") {
        return isSameMinute(taskTime, now);
    }

    let [time, modifier] = taskTime.split(' ');
    let [hours, minutes] = time.split(':');
    let taskHour = parseInt(hours);
    let taskMinute = parseInt(minutes);

    if (modifier === 'PM' && taskHour !== 12) taskHour += 12;
    if (modifier === 'AM' && taskHour === 12) taskHour = 0;

    let taskTotalMinutes = taskHour * 60 + taskMinute;
    let currentTotalMinutes = now.getHours() * 60 + now.getMinutes();
    let diff = taskTotalMinutes - currentTotalMinutes;

    if (reminderTime === "5min") return diff <= 5 && diff >= 0;
    if (reminderTime === "10min") return diff <= 10 && diff >= 0;
    if (reminderTime === "30min") return diff <= 30 && diff >= 0;

    return false;
}

// Update checkTaskReminders to use new time check
// (Replace your existing checkTaskReminders with this)
function checkTaskReminders() {
    if (!notificationEnabled) return;

    const today = getLocalDate();
    if (today !== lastCheckedDate) {
        notifiedTasks.clear();
        lastCheckedDate = today;
    }

    const tasksForDate = getTasksForDate(today);
    const now = new Date();

    tasksForDate.forEach(task => {
        if (!task.time) return;
        if (task.completed) return;
        if (notifiedTasks.has(task.id)) return;

        if (isTimeToRemind(task.time, now)) {
            sendNotification(task);
            notifiedTasks.add(task.id);
        }
    });
}


function playNotificationSound() {
    if (!soundEnabled) return;

    try {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        if (audioContext.state === 'suspended') {
            audioContext.resume();
        }
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        oscillator.frequency.value = 880;
        gainNode.gain.value = 0.3;
        oscillator.start();
        gainNode.gain.exponentialRampToValueAtTime(0.00001, audioContext.currentTime + 0.5);
        oscillator.stop(audioContext.currentTime + 0.5);
        console.log("🔔 Sound played!");
    } catch (e) {
        console.log("Sound error:", e);
    }
}

// Export/Import/Clear functions (from previous code)
function exportTasks() {
    const data = {
        tasks: allTasksByDate,
        specialTasks: allSpecialTasksByDate,
        calendarEvents: calendarEvents || [],
        exportDate: new Date().toISOString()
    };
    const jsonStr = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `taskflow_backup_${getLocalDate()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("📥 Tasks exported!");
}

function importTasks(file) {
    const reader = new FileReader();
    reader.onload = function (e) {
        try {
            const data = JSON.parse(e.target.result);
            if (data.tasks) allTasksByDate = data.tasks;
            if (data.specialTasks) allSpecialTasksByDate = data.specialTasks;
            if (data.calendarEvents && typeof calendarEvents !== 'undefined') calendarEvents = data.calendarEvents;
            saveTasksByDate();
            if (typeof saveCalendarEvents === 'function') saveCalendarEvents();
            renderAll();
            if (typeof renderCategoriesGrid === 'function') renderCategoriesGrid();
            if (typeof updateStatistics === 'function') updateStatistics();
            if (typeof updateAboutStats === 'function') updateAboutStats();
            if (typeof renderCalendarDays === 'function') renderCalendarDays();
            showToast("📤 Tasks imported!");
        } catch (error) {
            alert("Invalid backup file!");
        }
    };
    reader.readAsText(file);
}

function clearAllData() {
    if (confirm("⚠️ Delete EVERYTHING? This cannot be undone!")) {
        allTasksByDate = {};
        allSpecialTasksByDate = {};
        if (typeof calendarEvents !== 'undefined') calendarEvents = [];
        saveTasksByDate();
        if (typeof saveCalendarEvents === 'function') saveCalendarEvents();
        renderAll();
        if (typeof renderCategoriesGrid === 'function') renderCategoriesGrid();
        if (typeof updateStatistics === 'function') updateStatistics();
        if (typeof updateAboutStats === 'function') updateAboutStats();
        if (typeof renderCalendarDays === 'function') renderCalendarDays();
        if (typeof updateSpecialTaskCounts === 'function') updateSpecialTaskCounts();
        showToast("🗑️ All data cleared!");
    }
}

function showToast(message) {
    const toast = document.createElement("div");
    toast.innerText = message;
    toast.style.position = "fixed";
    toast.style.bottom = "20px";
    toast.style.right = "20px";
    toast.style.backgroundColor = "#2c6e9e";
    toast.style.color = "white";
    toast.style.padding = "12px 20px";
    toast.style.borderRadius = "40px";
    toast.style.fontSize = "13px";
    toast.style.zIndex = "9999";
    toast.style.boxShadow = "0 4px 12px rgba(0,0,0,0.15)";
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 2000);
}

// Initialize Settings Page
function initSettingsPage() {
    // Accent Color
    initAccentColor();

    // Font Size
    initFontSize();

    // Notification Settings
    loadNotificationSettings();

    document.getElementById("notificationToggle")?.addEventListener("change", (e) => {
        notificationEnabled = e.target.checked;
        saveNotificationSettings();
        if (notificationEnabled) requestNotificationPermission();
    });

    document.getElementById("reminderTimeSelect")?.addEventListener("change", (e) => {
        reminderTime = e.target.value;
        saveNotificationSettings();
    });

    document.getElementById("soundToggle")?.addEventListener("change", (e) => {
        soundEnabled = e.target.checked;
        saveNotificationSettings();
    });

    // Data Management
    document.getElementById("exportTasksBtn")?.addEventListener("click", exportTasks);
    document.getElementById("importTasksBtn")?.addEventListener("click", () => {
        document.getElementById("importFileInput")?.click();
    });
    document.getElementById("importFileInput")?.addEventListener("change", (e) => {
        if (e.target.files.length > 0) {
            importTasks(e.target.files[0]);
            e.target.value = "";
        }
    });
    document.getElementById("clearAllDataBtn")?.addEventListener("click", clearAllData);
}


// ========================================
// USER AUTHENTICATION
// ========================================

let currentUser = null;

// Load users from localStorage
function loadUsers() {
    const stored = localStorage.getItem("taskflow_users");
    if (stored) {
        return JSON.parse(stored);
    }
    return {};
}

// Save users to localStorage
function saveUsers(users) {
    localStorage.setItem("taskflow_users", JSON.stringify(users));
}

// Login function
function loginUser(email, password) {
    const users = loadUsers();
    const user = users[email];

    if (!user) {
        document.getElementById("loginError").innerText = "❌ User not found!";
        return false;
    }

    if (user.password !== password) {
        document.getElementById("loginError").innerText = "❌ Incorrect password!";
        return false;
    }

    // FIX
    currentUser = { ...user, email };

    localStorage.setItem("taskflow_current_user", JSON.stringify(currentUser));
    document.getElementById("loginError").innerText = "";
    return true;
}

// Signup function
function signupUser(name, email, password, confirmPassword) {
    if (!name || !email || !password) {
        document.getElementById("signupError").innerText = "❌ All fields required!";
        return false;
    }

    if (password !== confirmPassword) {
        document.getElementById("signupError").innerText = "❌ Passwords do not match!";
        return false;
    }

    if (password.length < 4) {
        document.getElementById("signupError").innerText = "❌ Password must be at least 4 characters!";
        return false;
    }

    const users = loadUsers();

    if (users[email]) {
        document.getElementById("signupError").innerText = "❌ Email already registered!";
        return false;
    }

    const newUser = {
        name: name,
        email: email,
        password: password,
        createdAt: new Date().toISOString()
    };

    users[email] = newUser;
    saveUsers(users);

    document.getElementById("signupError").innerText = "";
    return true;
}

// Logout function
function logoutUser() {
    currentUser = null;
    localStorage.removeItem("taskflow_current_user");
    document.getElementById("loginPage").style.display = "flex";
    document.getElementById("appContainer").style.display = "none";
    showToast("👋 Logged out successfully!");
}

// Check if user is already logged in
function checkLoggedInUser() {
    const storedUser = localStorage.getItem("taskflow_current_user");
    if (storedUser) {
        currentUser = JSON.parse(storedUser);

        document.getElementById("loginPage").style.display = "none";
        document.getElementById("appContainer").style.display = "block";

        // ✅ ADD THIS
        loadTasksByDate();

        renderAll();
        renderCategoriesGrid();
        updateStatistics();
        updateAboutStats();

        // welcome msg
        const welcomeMsg = document.querySelector(".welcomeMsg h1");
        if (welcomeMsg) {
            welcomeMsg.innerHTML = `WELCOME ${currentUser.name.split(' ')[0].toUpperCase()}`;
        }

        const userDiv = document.querySelector(".user");
        if (userDiv) {
            userDiv.innerHTML = currentUser.name.charAt(0).toUpperCase();
        }

        return true;
    }
    return false;
}


// Initialize Auth UI
function initAuth() {
    // Tab switching
    document.querySelectorAll(".auth-tab").forEach(tab => {
        tab.addEventListener("click", () => {
            const tabName = tab.dataset.tab;
            document.querySelectorAll(".auth-tab").forEach(t => t.classList.remove("active"));
            tab.classList.add("active");

            document.querySelectorAll(".auth-form").forEach(form => form.classList.remove("active-form"));
            if (tabName === "login") {
                document.getElementById("loginForm").classList.add("active-form");
            } else {
                document.getElementById("signupForm").classList.add("active-form");
            }

            // Clear errors
            document.getElementById("loginError").innerText = "";
            document.getElementById("signupError").innerText = "";
        });
    });

    // Login button
    document.getElementById("loginBtn").addEventListener("click", () => {
        const email = document.getElementById("loginEmail").value.trim();
        const password = document.getElementById("loginPassword").value;

        if (loginUser(email, password)) {
            document.getElementById("loginPage").style.display = "none";
            document.getElementById("appContainer").style.display = "block";

            // Update welcome message
            const welcomeMsg = document.querySelector(".welcomeMsg h1");
            if (welcomeMsg && currentUser) {
                welcomeMsg.innerHTML = `WELCOME ${currentUser.name.split(' ')[0].toUpperCase()}`;
            }

            // 🆕 UPDATE USER INITIAL IN PROFILE CIRCLE
            const userDiv = document.querySelector(".user");
            if (userDiv && currentUser) {
                const firstName = currentUser.name.split(' ')[0];
                const firstLetter = firstName.charAt(0).toUpperCase();
                userDiv.innerHTML = firstLetter;
            }

            // Load user's data
            loadTasksByDate();
            if (typeof renderAll === 'function') renderAll();
            if (typeof renderCategoriesGrid === 'function') renderCategoriesGrid();
            if (typeof updateStatistics === 'function') updateStatistics();
            if (typeof updateAboutStats === 'function') updateAboutStats();

            showToast(`🎉 Welcome back, ${currentUser.name}!`);
        }
    });

    // Signup button
    document.getElementById("signupBtn").addEventListener("click", () => {
        const name = document.getElementById("signupName").value.trim();
        const email = document.getElementById("signupEmail").value.trim();
        const password = document.getElementById("signupPassword").value;
        const confirmPassword = document.getElementById("signupConfirmPassword").value;

        if (signupUser(name, email, password, confirmPassword)) {
            // Auto login after signup
            if (loginUser(email, password)) {
                document.getElementById("loginPage").style.display = "none";
                document.getElementById("appContainer").style.display = "block";

                const welcomeMsg = document.querySelector(".welcomeMsg h1");
                if (welcomeMsg && currentUser) {
                    welcomeMsg.innerHTML = `WELCOME ${currentUser.name.split(' ')[0].toUpperCase()}`;
                }

                // 🆕 UPDATE USER INITIAL IN PROFILE CIRCLE
                const userDiv = document.querySelector(".user");
                if (userDiv && currentUser) {
                    const firstName = currentUser.name.split(' ')[0];
                    const firstLetter = firstName.charAt(0).toUpperCase();
                    userDiv.innerHTML = firstLetter;
                }

                showToast(`🎉 Account created! Welcome ${name}!`);
            }
        }
    });

    // Enter key support
    document.getElementById("loginEmail")?.addEventListener("keypress", (e) => {
        if (e.key === "Enter") document.getElementById("loginBtn").click();
    });
    document.getElementById("loginPassword")?.addEventListener("keypress", (e) => {
        if (e.key === "Enter") document.getElementById("loginBtn").click();
    });

    // Check if already logged in
    checkLoggedInUser();
}

// Add logout button to profile area
// Add logout button to profile area and update user initial
function addLogoutButton() {
    const profileDiv = document.querySelector(".profile");
    if (!profileDiv) return;

    // Update user initial (first letter of logged-in user's name)
    const userDiv = document.querySelector(".user");
    if (userDiv && currentUser) {
        const firstName = currentUser.name.split(' ')[0];
        const firstLetter = firstName.charAt(0).toUpperCase();
        userDiv.innerHTML = firstLetter;
    }

    // Add logout button if not exists
    if (!document.querySelector(".logout-btn")) {
        const logoutBtn = document.createElement("button");
        logoutBtn.innerHTML = "🚪";
        logoutBtn.className = "logout-btn";
        logoutBtn.title = "Logout";
        logoutBtn.style.background = "transparent";
        logoutBtn.style.border = "none";
        logoutBtn.style.fontSize = "20px";
        logoutBtn.style.cursor = "pointer";
        logoutBtn.style.padding = "5px";
        logoutBtn.style.borderRadius = "50%";
        logoutBtn.addEventListener("click", logoutUser);
        profileDiv.insertBefore(logoutBtn, profileDiv.firstChild);
    }
}

// Call initAuth on page load (replace existing initialize)




initAuth();
addLogoutButton();
setDate();
renderSimpleCalendar();
initDarkModeToggle();
requestNotificationPermission();
startReminderChecker();
initCalendarPage();
setDailyQuote();
initSettingsPage();


