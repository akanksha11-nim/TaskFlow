
import { useEffect, useState } from "react";
import API from "../services/api";
import {
  LayoutDashboard,
  ListTodo,
  Clock,
  CheckCircle,
  Plus,
  Search,
  Edit,
  Trash2,
  LogOut,
  X,
  CalendarDays,
  AlertCircle,
  Percent,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Moon,
  Sun,
  Bell
} from "lucide-react";

function Dashboard({
  user,
  onLogout,
  darkMode,
  onToggleDarkMode
}) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  // Notification states
  const [showNotifications, setShowNotifications] = useState(false);
  const [readNotifications, setReadNotifications] = useState([]);

  // Dashboard, Calendar and Kanban views
  const [activeView, setActiveView] = useState("dashboard");

  // Kanban drag-and-drop states
  const [draggedTaskId, setDraggedTaskId] = useState(null);
  const [dragOverStatus, setDragOverStatus] = useState("");

  const kanbanStatuses = [
    "Pending",
    "In Progress",
    "Completed"
  ];

  const [calendarDate, setCalendarDate] = useState(
    () => new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  );

  const [selectedDate, setSelectedDate] = useState(() => {
    const date = new Date();
    return [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0")
    ].join("-");
  });

  const emptyForm = {
    title: "",
    description: "",
    priority: "Medium",
    dueDate: "",
    status: "Pending"
  };

  const [form, setForm] = useState(emptyForm);

  // Format date using local date values
  const formatDateKey = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  // Get task date without timezone conversion
  const getTaskDateKey = (task) => {
    if (!task.dueDate) return "";
    return String(task.dueDate).slice(0, 10);
  };

  const todayKey = formatDateKey(new Date());

  // Generate notifications from tasks
  const notificationTodayKey = todayKey;

  const notificationNextTwoDays = new Date();
  notificationNextTwoDays.setDate(
    notificationNextTwoDays.getDate() + 2
  );

  const notificationNextTwoDaysKey = formatDateKey(
    notificationNextTwoDays
  );

  const notifications = tasks
    .filter(
      (task) =>
        task.status !== "Completed" &&
        task.dueDate
    )
    .map((task) => {
      const dueDate = getTaskDateKey(task);

      if (dueDate < notificationTodayKey) {
        return {
          id: `${task._id}-overdue`,
          title: "Overdue Task",
          message: `"${task.title}" is overdue.`,
          type: "overdue"
        };
      }

      if (dueDate <= notificationNextTwoDaysKey) {
        return {
          id: `${task._id}-upcoming`,
          title: "Upcoming Task",
          message: `"${task.title}" is due soon.`,
          type: "upcoming"
        };
      }

      return null;
    })
    .filter(Boolean);

  const unreadCount = notifications.filter(
    (notification) =>
      !readNotifications.includes(notification.id)
  ).length;

  const markNotificationRead = (id) => {
    setReadNotifications((previous) =>
      previous.includes(id)
        ? previous
        : [...previous, id]
    );
  };

  const markAllNotificationsRead = () => {
    setReadNotifications(
      notifications.map((notification) => notification.id)
    );
  };

  // Fetch logged-in user's tasks
  const fetchTasks = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await API.get("/tasks");
      setTasks(response.data);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load tasks."
      );

      if (err.response?.status === 401) {
        onLogout();
      }
    } finally {
      setLoading(false);
    }
  };

  // Initial task loading
  useEffect(() => {
    let ignore = false;

    const loadInitialTasks = async () => {
      try {
        const response = await API.get("/tasks");

        if (!ignore) {
          setTasks(response.data);
        }
      } catch (err) {
        if (!ignore) {
          setError(
            err.response?.data?.message || "Unable to load tasks."
          );

          if (err.response?.status === 401) {
            onLogout();
          }
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    loadInitialTasks();

    return () => {
      ignore = true;
    };
  }, [onLogout]);

  // Open create form
  const openCreateForm = (dateKey = "") => {
    setEditingId(null);

    setForm({
      ...emptyForm,
      dueDate: dateKey
    });

    setShowForm(true);
  };

  // Open edit form
  const openEditForm = (task) => {
    setEditingId(task._id);

    setForm({
      title: task.title || "",
      description: task.description || "",
      priority: task.priority || "Medium",
      dueDate: task.dueDate
        ? String(task.dueDate).slice(0, 10)
        : "",
      status: task.status || "Pending"
    });

    setShowForm(true);
  };

  // Handle form inputs
  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  };

  // Create or update task
  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const taskData = {
        ...form,
        dueDate: form.dueDate || null
      };

      if (editingId) {
        await API.put(`/tasks/${editingId}`, taskData);
      } else {
        await API.post("/tasks", taskData);
      }

      setShowForm(false);
      setForm(emptyForm);
      setEditingId(null);

      await fetchTasks();
    } catch (err) {
      alert(
        err.response?.data?.message || "Unable to save task."
      );
    }
  };

  // Delete task
  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this task?"
    );

    if (!confirmed) return;

    try {
      await API.delete(`/tasks/${id}`);
      await fetchTasks();
    } catch (err) {
      alert(
        err.response?.data?.message || "Unable to delete task."
      );
    }
  };

  // Update task status in MongoDB
  const handleStatusChange = async (task, newStatus) => {
    if (task.status === newStatus) return;

    try {
      await API.put(`/tasks/${task._id}`, {
        status: newStatus
      });

      await fetchTasks();
    } catch (err) {
      alert(
        err.response?.data?.message || "Unable to update status."
      );
    }
  };

  // Start dragging a Kanban card
  const handleDragStart = (event, task) => {
    event.dataTransfer.setData("text/plain", task._id);
    event.dataTransfer.effectAllowed = "move";

    setDraggedTaskId(task._id);
  };

  // Drop a task into another Kanban column
  const handleDrop = async (event, newStatus) => {
    event.preventDefault();

    const taskId = event.dataTransfer.getData("text/plain");
    const task = tasks.find((item) => item._id === taskId);

    setDragOverStatus("");
    setDraggedTaskId(null);

    if (task && task.status !== newStatus) {
      await handleStatusChange(task, newStatus);
    }
  };

  // Get tasks for a calendar date
  const getTasksForDate = (dateKey) => {
    return tasks.filter(
      (task) => getTaskDateKey(task) === dateKey
    );
  };

  // Change calendar month
  const changeMonth = (direction) => {
    setCalendarDate((current) =>
      new Date(
        current.getFullYear(),
        current.getMonth() + direction,
        1
      )
    );
  };

  // Return calendar to today
  const goToToday = () => {
    const today = new Date();

    setCalendarDate(
      new Date(today.getFullYear(), today.getMonth(), 1)
    );

    setSelectedDate(formatDateKey(today));
  };

  // Generate calendar dates
  const calendarDays = (() => {
    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();

    const firstDay = new Date(year, month, 1);
    const startingOffset = (firstDay.getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const totalCells =
      Math.ceil((startingOffset + daysInMonth) / 7) * 7;

    return Array.from({ length: totalCells }, (_, index) =>
      new Date(year, month, index - startingOffset + 1)
    );
  })();

  const selectedDateTasks = getTasksForDate(selectedDate);

  // Search and filter
  const filteredTasks = tasks.filter((task) => {
    const matchesSearch =
      task.title.toLowerCase().includes(search.toLowerCase()) ||
      (task.description || "")
        .toLowerCase()
        .includes(search.toLowerCase());

    const matchesFilter =
      filter === "All" || task.status === filter;

    return matchesSearch && matchesFilter;
  });

  // Dashboard statistics
  const totalTasks = tasks.length;

  const pendingTasks = tasks.filter(
    (task) => task.status === "Pending"
  ).length;

  const progressTasks = tasks.filter(
    (task) => task.status === "In Progress"
  ).length;

  const completedTasks = tasks.filter(
    (task) => task.status === "Completed"
  ).length;

  const overdueTasks = tasks.filter((task) => {
    if (!task.dueDate || task.status === "Completed") {
      return false;
    }

    return getTaskDateKey(task) < todayKey;
  }).length;

  const completionPercentage = totalTasks === 0
    ? 0
    : Math.round((completedTasks / totalTasks) * 100);

  // Weekly analytics
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const weekStart = new Date(today);
  weekStart.setDate(
    today.getDate() - ((today.getDay() + 6) % 7)
  );

  const weeklyCompletions = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(weekStart);
    date.setDate(weekStart.getDate() + index);

    const dateKey = formatDateKey(date);

    return {
      key: dateKey,
      label: date.toLocaleDateString(undefined, {
        weekday: "short"
      }),
      count: tasks.filter((task) => {
        if (task.status !== "Completed" || !task.completedAt) {
          return false;
        }

        const completedDate = new Date(task.completedAt);

        return formatDateKey(completedDate) === dateKey;
      }).length
    };
  });

  const maxWeeklyCompletions = Math.max(
    1,
    ...weeklyCompletions.map(({ count }) => count)
  );

  const metricValue = (value) => (
    loading || error ? "—" : value
  );

  const hasTasks = tasks.length > 0;

  const hasWeeklyCompletions = weeklyCompletions.some(
    ({ count }) => count > 0
  );

  const getPriorityClass = (priority) => {
    return (priority || "Medium").toLowerCase();
  };

  const getStatusClass = (status) => {
    if (status === "In Progress") return "in-progress";
    return (status || "Pending").toLowerCase();
  };

  return (
    <div className="tf-layout">

      {/* SIDEBAR */}
      <aside className="tf-sidebar">
        <h2 className="tf-logo">
          TaskFlow<span>.</span>
        </h2>

        <button
          type="button"
          className={`tf-nav-item ${activeView === "dashboard" ? "active" : ""}`}
          onClick={() => setActiveView("dashboard")}
        >
          <LayoutDashboard size={19} />
          <span>Dashboard</span>
        </button>

        <button
          type="button"
          className={`tf-nav-item ${activeView === "calendar" ? "active" : ""}`}
          onClick={() => setActiveView("calendar")}
        >
          <CalendarDays size={19} />
          <span>Calendar</span>
        </button>

        <button
          type="button"
          className={`tf-nav-item ${activeView === "kanban" ? "active" : ""}`}
          onClick={() => setActiveView("kanban")}
        >
          <Columns3 size={19} />
          <span>Kanban Board</span>
        </button>

        {/* DARK MODE TOGGLE */}
        <button
          type="button"
          className="tf-theme-toggle"
          onClick={onToggleDarkMode}
        >
          {darkMode ? <Sun size={19} /> : <Moon size={19} />}
          <span>{darkMode ? "Light Mode" : "Dark Mode"}</span>
        </button>

        <div className="tf-user-card">
          <div className="tf-avatar">
            {(user?.name || "U").charAt(0).toUpperCase()}
          </div>

          <div className="tf-user-info">
            <strong>{user?.name || "User"}</strong>
            <span>{user?.email || ""}</span>
          </div>
        </div>

        <button
          className="tf-logout"
          onClick={onLogout}
        >
          <LogOut size={18} />
          Logout
        </button>
      </aside>

      {/* MAIN CONTENT */}
      <main className="tf-main">

        {/* HEADER */}
        <header className="tf-header">
          <div>
            <h1>
              {activeView === "dashboard"
                ? "My Dashboard"
                : activeView === "calendar"
                  ? "Task Calendar"
                  : "Kanban Board"}
            </h1>

            <p>
              {activeView === "dashboard"
                ? "Manage your tasks and stay productive."
                : activeView === "calendar"
                  ? "Plan and organize your tasks by date."
                  : "Organize your work and track task progress."}
            </p>
          </div>

          <div className="tf-header-actions">

            {/* NOTIFICATION BELL */}
            <div className="tf-notification-wrapper">
              <button
                type="button"
                className="tf-notification-btn"
                onClick={() =>
                  setShowNotifications((previous) => !previous)
                }
                aria-label={`Notifications: ${unreadCount} unread`}
                aria-expanded={showNotifications}
              >
                <Bell size={21} />

                {unreadCount > 0 && (
                  <span className="tf-notification-count">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div className="tf-notification-dropdown">
                  <div className="tf-notification-heading">
                    <h3>Notifications</h3>

                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                      >
                        Mark all read
                      </button>
                    )}
                  </div>

                  {notifications.length === 0 ? (
                    <div className="tf-notification-empty">
                      <Bell size={28} />
                      <p>No notifications right now!</p>
                    </div>
                  ) : (
                    <div className="tf-notification-list">
                      {notifications.map((notification) => {
                        const isRead = readNotifications.includes(
                          notification.id
                        );

                        return (
                          <button
                            type="button"
                            key={notification.id}
                            className={`tf-notification-item ${notification.type} ${isRead ? "read" : "unread"}`}
                            onClick={() =>
                              markNotificationRead(notification.id)
                            }
                          >
                            <span className="tf-notification-indicator" />

                            <span className="tf-notification-content">
                              <strong>{notification.title}</strong>
                              <span>{notification.message}</span>
                            </span>

                            {!isRead && (
                              <span className="tf-unread-dot" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* ADD TASK BUTTON */}
            <button
              className="tf-primary-btn"
              onClick={() =>
                activeView === "calendar"
                  ? openCreateForm(selectedDate)
                  : openCreateForm()
              }
            >
              <Plus size={19} />
              {activeView === "dashboard" ? "Add New Task" : "Add Task"}
            </button>

          </div>
        </header>

        {/* ERROR */}
        {error && (
          <div className="tf-error">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        {/* DASHBOARD VIEW */}
        {activeView === "dashboard" ? (
          <>
            {/* STATISTICS */}
            <section className="tf-stats">
              <div className="tf-stat-card">
                <div className="tf-stat-icon purple">
                  <ListTodo size={23} />
                </div>
                <span>Total Tasks</span>
                <h2>{metricValue(totalTasks)}</h2>
              </div>

              <div className="tf-stat-card">
                <div className="tf-stat-icon green">
                  <CheckCircle size={23} />
                </div>
                <span>Completed</span>
                <h2>{metricValue(completedTasks)}</h2>
              </div>

              <div className="tf-stat-card">
                <div className="tf-stat-icon orange">
                  <Clock size={23} />
                </div>
                <span>Pending</span>
                <h2>{metricValue(pendingTasks)}</h2>
              </div>

              <div className="tf-stat-card">
                <div className="tf-stat-icon blue">
                  <Clock size={23} />
                </div>
                <span>In Progress</span>
                <h2>{metricValue(progressTasks)}</h2>
              </div>

              <div className="tf-stat-card">
                <div className="tf-stat-icon red">
                  <AlertCircle size={23} />
                </div>
                <span>Overdue</span>
                <h2>{metricValue(overdueTasks)}</h2>
              </div>

              <div className="tf-stat-card">
                <div className="tf-stat-icon purple">
                  <Percent size={23} />
                </div>
                <span>Completion</span>
                <h2>{metricValue(`${completionPercentage}%`)}</h2>
              </div>
            </section>

            {/* WEEKLY ANALYTICS */}
            <section
              className="tf-analytics-card"
              aria-labelledby="weekly-analytics-title"
            >
              <div className="tf-analytics-heading">
                <div>
                  <h2 id="weekly-analytics-title">
                    Weekly Productivity
                  </h2>
                  <p>Tasks completed each day this week</p>
                </div>

                <span className="tf-weekly-total">
                  {metricValue(
                    weeklyCompletions.reduce(
                      (total, day) => total + day.count,
                      0
                    )
                  )} completed
                </span>
              </div>

              {loading ? (
                <div className="tf-chart-message">
                  Loading weekly analytics...
                </div>
              ) : error ? (
                <div className="tf-chart-message">
                  Weekly analytics unavailable.
                </div>
              ) : !hasTasks ? (
                <div className="tf-chart-message">
                  Create a task to start tracking your productivity.
                </div>
              ) : !hasWeeklyCompletions ? (
                <div className="tf-chart-message">
                  No tasks completed this week yet.
                </div>
              ) : (
                <div
                  className="tf-weekly-chart"
                  role="img"
                  aria-label="Completed tasks by day this week"
                >
                  {weeklyCompletions.map(({ key, label, count }) => (
                    <div
                      className="tf-chart-day"
                      key={key}
                      aria-label={`${label}: ${count} completed`}
                    >
                      <span className="tf-chart-count">
                        {count || ""}
                      </span>

                      <div className="tf-chart-track">
                        <div
                          className="tf-chart-bar"
                          style={{
                            height: `${count === 0 ? 0 : Math.max(8, (count / maxWeeklyCompletions) * 100)}%`
                          }}
                        />
                      </div>

                      <span className="tf-chart-label">
                        {label}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* TASK SECTION */}
            <section className="tf-task-section">
              <div className="tf-task-heading">
                <div>
                  <h2>My Tasks</h2>
                  <p>
                    Keep track of everything you need to do.
                  </p>
                </div>

                <div className="tf-search">
                  <Search size={18} />
                  <input
                    type="text"
                    placeholder="Search tasks..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
              </div>

              {/* FILTERS */}
              <div className="tf-filters">
                {["All", "Pending", "In Progress", "Completed"].map(
                  (status) => (
                    <button
                      key={status}
                      className={filter === status ? "selected" : ""}
                      onClick={() => setFilter(status)}
                    >
                      {status}
                    </button>
                  )
                )}
              </div>

              {/* TASK LIST */}
              {loading ? (
                <div className="tf-empty">
                  Loading your tasks...
                </div>
              ) : filteredTasks.length === 0 ? (
                <div className="tf-empty">
                  <ListTodo size={42} />
                  <h3>No tasks found</h3>
                  <p>
                    Create a new task or change your search/filter.
                  </p>

                  <button
                    className="tf-primary-btn"
                    onClick={() => openCreateForm()}
                  >
                    <Plus size={18} />
                    Create Your First Task
                  </button>
                </div>
              ) : (
                <div className="tf-task-list">
                  {filteredTasks.map((task) => (
                    <article
                      className="tf-task-card"
                      key={task._id}
                    >
                      <div className="tf-task-top">
                        <div className="tf-task-details">
                          <h3>{task.title}</h3>
                          <p>
                            {task.description || "No description added."}
                          </p>
                        </div>

                        <div className="tf-task-actions">
                          <button
                            title="Edit task"
                            onClick={() => openEditForm(task)}
                          >
                            <Edit size={17} />
                          </button>

                          <button
                            title="Delete task"
                            className="delete"
                            onClick={() => handleDelete(task._id)}
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>
                      </div>

                      <div className="tf-task-bottom">
                        <span className={`tf-badge ${getPriorityClass(task.priority)}`}>
                          {task.priority}
                        </span>

                        <span className={`tf-badge ${getStatusClass(task.status)}`}>
                          {task.status}
                        </span>

                        {task.dueDate && (
                          <span className="tf-due-date">
                            <CalendarDays size={15} />
                            {new Date(
                              `${getTaskDateKey(task)}T00:00:00`
                            ).toLocaleDateString()}
                          </span>
                        )}

                        <select
                          value={task.status}
                          onChange={(e) =>
                            handleStatusChange(task, e.target.value)
                          }
                          aria-label={`Change status for ${task.title}`}
                        >
                          <option value="Pending">Pending</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Completed">Completed</option>
                        </select>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </>
        ) : activeView === "calendar" ? (
          /* CALENDAR VIEW */
          <section className="tf-calendar-section">
            <div className="tf-calendar-header">
              <div>
                <h2>
                  {calendarDate.toLocaleDateString("en-US", {
                    month: "long",
                    year: "numeric"
                  })}
                </h2>
                <p>View and manage your tasks by date.</p>
              </div>

              <div className="tf-calendar-controls">
                <button
                  type="button"
                  className="tf-today-btn"
                  onClick={goToToday}
                >
                  Today
                </button>

                <button
                  type="button"
                  className="tf-calendar-arrow"
                  onClick={() => changeMonth(-1)}
                  aria-label="Previous month"
                >
                  <ChevronLeft size={20} />
                </button>

                <button
                  type="button"
                  className="tf-calendar-arrow"
                  onClick={() => changeMonth(1)}
                  aria-label="Next month"
                >
                  <ChevronRight size={20} />
                </button>
              </div>
            </div>

            <div className="tf-calendar-legend">
              <span>
                <i className="tf-calendar-dot pending-dot" />
                Pending
              </span>

              <span>
                <i className="tf-calendar-dot in-progress-dot" />
                In Progress
              </span>

              <span>
                <i className="tf-calendar-dot completed-dot" />
                Completed
              </span>
            </div>

            <div className="tf-calendar-weekdays">
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(
                (day) => (
                  <div key={day}>{day}</div>
                )
              )}
            </div>

            {loading ? (
              <div className="tf-calendar-message">
                Loading calendar...
              </div>
            ) : error ? (
              <div className="tf-calendar-message">
                Unable to load calendar tasks.
              </div>
            ) : (
              <div className="tf-calendar-grid">
                {calendarDays.map((date) => {
                  const dateKey = formatDateKey(date);
                  const dayTasks = getTasksForDate(dateKey);

                  const isCurrentMonth =
                    date.getMonth() === calendarDate.getMonth();

                  const isToday = dateKey === todayKey;
                  const isSelected = dateKey === selectedDate;

                  return (
                    <button
                      type="button"
                      key={dateKey}
                      className={[
                        "tf-calendar-day",
                        !isCurrentMonth ? "other-month" : "",
                        isToday ? "today" : "",
                        isSelected ? "selected" : ""
                      ].filter(Boolean).join(" ")}
                      onClick={() => {
                        setSelectedDate(dateKey);

                        if (!isCurrentMonth) {
                          setCalendarDate(
                            new Date(
                              date.getFullYear(),
                              date.getMonth(),
                              1
                            )
                          );
                        }
                      }}
                    >
                      <span className="tf-calendar-day-number">
                        {date.getDate()}
                      </span>

                      {dayTasks.length > 0 && (
                        <div className="tf-calendar-day-tasks">
                          {dayTasks.slice(0, 3).map((task) => (
                            <span
                              key={task._id}
                              className={`tf-calendar-dot ${getStatusClass(task.status)}-dot`}
                              title={`${task.title} - ${task.status}`}
                            />
                          ))}

                          {dayTasks.length > 3 && (
                            <span className="tf-calendar-more">
                              +{dayTasks.length - 3}
                            </span>
                          )}
                        </div>
                      )}

                      {dayTasks.length > 0 && (
                        <span className="tf-calendar-task-count">
                          {dayTasks.length}{" "}
                          {dayTasks.length === 1 ? "task" : "tasks"}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {/* SELECTED DATE TASKS */}
            <div className="tf-selected-date-section">
              <div className="tf-selected-date-heading">
                <div>
                  <h3>
                    {new Date(
                      `${selectedDate}T00:00:00`
                    ).toLocaleDateString("en-US", {
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                      year: "numeric"
                    })}
                  </h3>

                  <p>
                    {selectedDateTasks.length}{" "}
                    {selectedDateTasks.length === 1 ? "task" : "tasks"} scheduled
                  </p>
                </div>

                <button
                  type="button"
                  className="tf-primary-btn"
                  onClick={() => openCreateForm(selectedDate)}
                >
                  <Plus size={18} />
                  Add Task
                </button>
              </div>

              {loading ? (
                <div className="tf-calendar-message">
                  Loading tasks...
                </div>
              ) : error ? (
                <div className="tf-calendar-message">
                  Unable to load tasks.
                </div>
              ) : selectedDateTasks.length === 0 ? (
                <div className="tf-calendar-empty">
                  <CalendarDays size={36} />
                  <h3>No tasks for this date</h3>
                  <p>
                    Add a task to schedule something for this day.
                  </p>
                </div>
              ) : (
                <div className="tf-task-list">
                  {selectedDateTasks.map((task) => (
                    <article
                      className="tf-task-card"
                      key={task._id}
                    >
                      <div className="tf-task-top">
                        <div className="tf-task-details">
                          <h3>{task.title}</h3>
                          <p>
                            {task.description || "No description added."}
                          </p>
                        </div>

                        <div className="tf-task-actions">
                          <button
                            title="Edit task"
                            onClick={() => openEditForm(task)}
                          >
                            <Edit size={17} />
                          </button>

                          <button
                            title="Delete task"
                            className="delete"
                            onClick={() => handleDelete(task._id)}
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>
                      </div>

                      <div className="tf-task-bottom">
                        <span className={`tf-badge ${getPriorityClass(task.priority)}`}>
                          {task.priority}
                        </span>

                        <span className={`tf-badge ${getStatusClass(task.status)}`}>
                          {task.status}
                        </span>

                        <select
                          value={task.status}
                          onChange={(e) =>
                            handleStatusChange(task, e.target.value)
                          }
                          aria-label={`Change status for ${task.title}`}
                        >
                          <option value="Pending">Pending</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Completed">Completed</option>
                        </select>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </section>
        ) : (
          /* KANBAN BOARD VIEW */
          <section className="tf-kanban-section">
            <div className="tf-kanban-header">
              <div>
                <h2>Task Board</h2>
                <p>
                  Drag and drop tasks to update their status.
                </p>
              </div>
            </div>

            {loading ? (
              <div className="tf-kanban-loading">
                Loading your tasks...
              </div>
            ) : error ? (
              <div className="tf-kanban-loading">
                Unable to load tasks.
              </div>
            ) : (
              <div className="tf-kanban-board">
                {kanbanStatuses.map((status) => {
                  const columnTasks = tasks.filter(
                    (task) => task.status === status
                  );

                  return (
                    <div
                      key={status}
                      className={`tf-kanban-column ${dragOverStatus === status ? "drag-over" : ""}`}
                      onDragOver={(event) => {
                        event.preventDefault();
                        event.dataTransfer.dropEffect = "move";
                        setDragOverStatus(status);
                      }}
                      onDrop={(event) => handleDrop(event, status)}
                      onDragLeave={() => setDragOverStatus("")}
                    >
                      <div className="tf-kanban-column-header">
                        <div className="tf-kanban-column-title">
                          <span className={`tf-kanban-indicator ${getStatusClass(status)}`} />
                          {status}
                        </div>

                        <span className="tf-kanban-column-count">
                          {columnTasks.length}
                        </span>
                      </div>

                      <div className="tf-kanban-cards">
                        {columnTasks.length === 0 ? (
                          <div className="tf-kanban-empty">
                            Drop a task here
                          </div>
                        ) : (
                          columnTasks.map((task) => (
                            <article
                              key={task._id}
                              className={`tf-kanban-card ${draggedTaskId === task._id ? "dragging" : ""}`}
                              draggable
                              onDragStart={(event) =>
                                handleDragStart(event, task)
                              }
                              onDragEnd={() => {
                                setDraggedTaskId(null);
                                setDragOverStatus("");
                              }}
                            >
                              <h3>{task.title}</h3>

                              <p>
                                {task.description || "No description added."}
                              </p>

                              <div className="tf-kanban-card-meta">
                                <span className={`tf-badge ${getPriorityClass(task.priority)}`}>
                                  {task.priority}
                                </span>

                                {task.dueDate && (
                                  <span className="tf-due-date">
                                    <CalendarDays size={14} />
                                    {new Date(
                                      `${getTaskDateKey(task)}T00:00:00`
                                    ).toLocaleDateString()}
                                  </span>
                                )}
                              </div>

                              <div className="tf-kanban-card-footer">
                                <select
                                  value={task.status}
                                  onChange={(event) =>
                                    handleStatusChange(
                                      task,
                                      event.target.value
                                    )
                                  }
                                  aria-label={`Change status for ${task.title}`}
                                  onClick={(event) =>
                                    event.stopPropagation()
                                  }
                                >
                                  <option value="Pending">Pending</option>
                                  <option value="In Progress">In Progress</option>
                                  <option value="Completed">Completed</option>
                                </select>

                                <div className="tf-kanban-actions">
                                  <button
                                    type="button"
                                    title="Edit task"
                                    onClick={() => openEditForm(task)}
                                  >
                                    <Edit size={16} />
                                  </button>

                                  <button
                                    type="button"
                                    title="Delete task"
                                    className="delete"
                                    onClick={() =>
                                      handleDelete(task._id)
                                    }
                                  >
                                    <Trash2 size={16} />
                                  </button>
                                </div>
                              </div>
                            </article>
                          ))
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </main>

      {/* CREATE / EDIT MODAL */}
      {showForm && (
        <div className="tf-modal-overlay">
          <div className="tf-modal">
            <div className="tf-modal-header">
              <div>
                <h2>
                  {editingId ? "Edit Task" : "Create New Task"}
                </h2>
                <p>Enter your task details below.</p>
              </div>

              <button
                className="tf-close"
                onClick={() => setShowForm(false)}
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <label>Task Title</label>
              <input
                type="text"
                name="title"
                placeholder="Enter task title"
                value={form.title}
                onChange={handleChange}
                required
              />

              <label>Description</label>
              <textarea
                name="description"
                placeholder="Describe your task..."
                value={form.description}
                onChange={handleChange}
                rows="3"
              />

              <div className="tf-form-row">
                <div>
                  <label>Priority</label>
                  <select
                    name="priority"
                    value={form.priority}
                    onChange={handleChange}
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>

                <div>
                  <label>Status</label>
                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                  >
                    <option value="Pending">Pending</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
              </div>

              <label>Due Date</label>
              <input
                type="date"
                name="dueDate"
                value={form.dueDate}
                onChange={handleChange}
              />

              <div className="tf-modal-actions">
                <button
                  type="button"
                  className="tf-cancel-btn"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="tf-primary-btn"
                >
                  {editingId ? "Save Changes" : "Create Task"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;