const API = "/api/tasks";

const $ = (id) => document.getElementById(id);

let currentPage = 1;
let totalPages = 1;
let searchTimer;
let requestId = 0;

// API request handler
async function apiRequest(url, method = "GET", data) {
    const options = {
        method,
        credentials: "same-origin",
        cache: "no-store",
        headers: {
            "Content-Type": "application/json"
        }
    };

    if (data !== undefined) {
        options.body = JSON.stringify(data);
    }

    const response = await fetch(url, options);
    const result = await response.json().catch(() => ({}));

    if (response.status === 401) {
        window.location.href = "/login.html";
        throw new Error("Please log in.");
    }

    if (!response.ok || result.success === false) {
        throw new Error(result.message || "Request failed.");
    }

    return result;
}

// Display messages
function showMessage(message, type = "success") {
    $("task-message").textContent = message;
    $("task-message").className = type;
}

// Check login session
async function initialize() {
    try {
        const result = await apiRequest("/api/auth/profile");
        const user = result.user || result.data;

        $("welcome-user").textContent =
            `Welcome, ${user?.name || "User"}`;

        $("session-message").hidden = true;
        $("task-app").hidden = false;

        await Promise.all([
            loadTasks(),
            loadStats()
        ]);

    } catch (error) {
        $("session-message").textContent = error.message;
    }
}

// Fetch tasks
async function loadTasks() {
    const id = ++requestId;

    $("loading-state").hidden = false;
    $("empty-state").hidden = true;
    $("task-list").replaceChildren();

    try {
        const params = new URLSearchParams({
            page: currentPage,
            limit: 5,
            search: $("search-input").value.trim(),
            status: $("status-filter").value,
            priority: $("priority-filter").value
        });

        const result = await apiRequest(`${API}?${params}`);

        if (id !== requestId) return;

        totalPages = result.pagination.totalPages || 1;

        if (currentPage > totalPages) {
            currentPage = totalPages;
            return loadTasks();
        }

        renderTasks(result.data);

        $("page-info").textContent =
            `Page ${currentPage} of ${totalPages}`;

        $("prev-page").disabled = currentPage <= 1;
        $("next-page").disabled = currentPage >= totalPages;

    } catch (error) {
        if (id === requestId) {
            showMessage(error.message, "error");
        }
    } finally {
        if (id === requestId) {
            $("loading-state").hidden = true;
        }
    }
}

// Task statistics
async function loadStats() {
    try {
        const statuses = [
            "pending",
            "in-progress",
            "completed"
        ];

        const results = await Promise.all(
            statuses.map(status =>
                apiRequest(`${API}?status=${status}&limit=1`)
            )
        );

        const counts = results.map(
            result => Number(result.pagination.totalTasks)
        );

        $("pending-tasks").textContent = counts[0];
        $("progress-tasks").textContent = counts[1];
        $("completed-tasks").textContent = counts[2];

        $("total-tasks").textContent =
            counts.reduce((sum, count) => sum + count, 0);

    } catch (error) {
        [
            "total-tasks",
            "pending-tasks",
            "progress-tasks",
            "completed-tasks"
        ].forEach(id => $(id).textContent = "—");
    }
}

// Create HTML elements safely
function createElement(tag, className, text) {
    const element = document.createElement(tag);

    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;

    return element;
}

// Display tasks
function renderTasks(tasks) {
    const list = $("task-list");
    list.replaceChildren();

    $("empty-state").hidden = tasks.length !== 0;

    tasks.forEach(task => {
        const card = createElement("article", "task-card");

        const title = createElement("h3", "", task.title);

        const description = createElement(
            "p",
            "task-description",
            task.description || "No description"
        );

        const meta = createElement("div", "task-meta");

        const status = createElement(
            "span",
            `badge ${task.status}`,
            task.status
        );

        const priority = createElement(
            "span",
            `badge ${task.priority}`,
            `${task.priority} priority`
        );

        const dueDate = createElement(
            "span",
            "due-date",
            task.due_date
                ? `Due: ${String(task.due_date).slice(0, 10)}`
                : "No due date"
        );

        meta.append(status, priority, dueDate);

        const actions = createElement("div", "task-actions");

        const editButton = createElement(
            "button",
            "edit-btn",
            "Edit"
        );

        const deleteButton = createElement(
            "button",
            "delete-btn",
            "Delete"
        );

        editButton.addEventListener("click", () => openModal(task));

        deleteButton.addEventListener("click", () => deleteTask(task.id));

        actions.append(editButton, deleteButton);

        card.append(title, description, meta, actions);

        list.appendChild(card);
    });
}

// Open task form
function openModal(task = null) {
    $("task-form").reset();
    $("form-message").textContent = "";

    $("modal-title").textContent =
        task ? "Edit Task" : "Create New Task";

    $("task-id").value = task?.id || "";
    $("task-title").value = task?.title || "";
    $("task-description").value = task?.description || "";
    $("task-priority").value = task?.priority || "medium";
    $("task-status").value = task?.status || "pending";

    $("task-due-date").value = task?.due_date
        ? String(task.due_date).slice(0, 10)
        : "";

    $("task-modal").showModal();
}

// Close task form
function closeModal() {
    $("task-modal").close();
}

// Create or update task
$("task-form").addEventListener("submit", async (event) => {
    event.preventDefault();

    const id = $("task-id").value;

    const data = {
        title: $("task-title").value.trim(),
        description: $("task-description").value.trim(),
        priority: $("task-priority").value,
        status: $("task-status").value,
        due_date: $("task-due-date").value || null
    };

    $("save-task").disabled = true;
    $("save-task").textContent = "Saving...";
    $("form-message").textContent = "";

    try {
        if (id) {
            await apiRequest(`${API}/${id}`, "PUT", data);
        } else {
            await apiRequest(API, "POST", data);
            currentPage = 1;
        }

        closeModal();

        showMessage(
            id ? "Task updated successfully!"
                : "Task created successfully!"
        );

        await Promise.all([loadTasks(), loadStats()]);

    } catch (error) {
        $("form-message").textContent = error.message;
        $("form-message").className = "error";

    } finally {
        $("save-task").disabled = false;
        $("save-task").textContent = "Save Task";
    }
});

// Delete task
async function deleteTask(id) {
    if (!confirm("Are you sure you want to delete this task?")) {
        return;
    }

    try {
        await apiRequest(`${API}/${id}`, "DELETE");

        showMessage("Task deleted successfully!");

        await Promise.all([loadTasks(), loadStats()]);

    } catch (error) {
        showMessage(error.message, "error");
    }
}

// Search
$("search-input").addEventListener("input", () => {
    clearTimeout(searchTimer);

    searchTimer = setTimeout(() => {
        currentPage = 1;
        loadTasks();
    }, 350);
});

// Filters
["status-filter", "priority-filter"].forEach(id => {
    $(id).addEventListener("change", () => {
        currentPage = 1;
        loadTasks();
    });
});

// Pagination
$("prev-page").addEventListener("click", () => {
    if (currentPage > 1) {
        currentPage--;
        loadTasks();
    }
});

$("next-page").addEventListener("click", () => {
    if (currentPage < totalPages) {
        currentPage++;
        loadTasks();
    }
});

// Modal buttons
$("add-task-btn").addEventListener("click", () => openModal());
$("close-modal").addEventListener("click", closeModal);
$("cancel-task").addEventListener("click", closeModal);

// Logout
$("logout-btn").addEventListener("click", async () => {
    try {
        await apiRequest("/api/auth/logout", "POST");
        window.location.href = "/login.html";
    } catch (error) {
        showMessage(error.message, "error");
    }
});

// Start application
initialize();