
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
  Percent
} from "lucide-react";

function Dashboard({ user, onLogout }) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const emptyForm = {
    title: "",
    description: "",
    priority: "Medium",
    dueDate: "",
    status: "Pending"
  };

  const [form, setForm] = useState(emptyForm);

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

  // Open form for creating a task
  const openCreateForm = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  // Open form for editing a task
  const openEditForm = (task) => {
    setEditingId(task._id);

    setForm({
      title: task.title || "",
      description: task.description || "",
      priority: task.priority || "Medium",
      dueDate: task.dueDate
        ? new Date(task.dueDate).toISOString().split("T")[0]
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

  // Update task status
  const handleStatusChange = async (task, newStatus) => {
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

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayKey = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0")
  ].join("-");

  const overdueTasks = tasks.filter((task) => {
    if (!task.dueDate || task.status === "Completed") {
      return false;
    }

    return new Date(task.dueDate).toISOString().slice(0, 10) < todayKey;
  }).length;

  const completionPercentage = totalTasks === 0
    ? 0
    : Math.round((completedTasks / totalTasks) * 100);

  const weekStart = new Date(today);
  weekStart.setDate(today.getDate() - ((today.getDay() + 6) % 7));
  const weeklyCompletions = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(weekStart);
    date.setDate(weekStart.getDate() + index);
    const dateKey = [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0")
    ].join("-");

    return {
      key: dateKey,
      label: date.toLocaleDateString(undefined, { weekday: "short" }),
      count: tasks.filter((task) => {
        if (task.status !== "Completed" || !task.completedAt) {
          return false;
        }

        const completedAt = new Date(task.completedAt);
        const completedDateKey = [
          completedAt.getFullYear(),
          String(completedAt.getMonth() + 1).padStart(2, "0"),
          String(completedAt.getDate()).padStart(2, "0")
        ].join("-");

        return completedDateKey === dateKey;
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
  const hasWeeklyCompletions = weeklyCompletions.some(({ count }) => count > 0);

  const getPriorityClass = (priority) => {
    return priority.toLowerCase();
  };

  const getStatusClass = (status) => {
    if (status === "In Progress") return "in-progress";
    return status.toLowerCase();
  };

  return (
    <div className="tf-layout">

      {/* SIDEBAR */}
      <aside className="tf-sidebar">
        <h2 className="tf-logo">
          TaskFlow<span>.</span>
        </h2>

        <div className="tf-nav-item active">
          <LayoutDashboard size={19} />
          <span>Dashboard</span>
        </div>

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

        <header className="tf-header">
          <div>
            <h1>My Dashboard</h1>
            <p>Manage your tasks and stay productive.</p>
          </div>

          <button
            className="tf-primary-btn"
            onClick={openCreateForm}
          >
            <Plus size={19} />
            Add New Task
          </button>
        </header>

        {/* ERROR */}
        {error && (
          <div className="tf-error">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        {/* STATISTICS */}
        <section className="tf-stats">
          <div className="tf-stat-card">
            <div className="tf-stat-icon purple"><ListTodo size={23} /></div>
            <span>Total Tasks</span>
            <h2>{metricValue(totalTasks)}</h2>
          </div>
          <div className="tf-stat-card">
            <div className="tf-stat-icon green"><CheckCircle size={23} /></div>
            <span>Completed</span>
            <h2>{metricValue(completedTasks)}</h2>
          </div>
          <div className="tf-stat-card">
            <div className="tf-stat-icon orange"><Clock size={23} /></div>
            <span>Pending</span>
            <h2>{metricValue(pendingTasks)}</h2>
          </div>
          <div className="tf-stat-card">
            <div className="tf-stat-icon blue"><Clock size={23} /></div>
            <span>In Progress</span>
            <h2>{metricValue(progressTasks)}</h2>
          </div>
          <div className="tf-stat-card">
            <div className="tf-stat-icon red"><AlertCircle size={23} /></div>
            <span>Overdue</span>
            <h2>{metricValue(overdueTasks)}</h2>
          </div>
          <div className="tf-stat-card">
            <div className="tf-stat-icon purple"><Percent size={23} /></div>
            <span>Completion</span>
            <h2>{metricValue(`${completionPercentage}%`)}</h2>
          </div>
        </section>

        <section className="tf-analytics-card" aria-labelledby="weekly-analytics-title">
          <div className="tf-analytics-heading">
            <div>
              <h2 id="weekly-analytics-title">Weekly Productivity</h2>
              <p>Tasks completed each day this week</p>
            </div>
            <span className="tf-weekly-total">
              {metricValue(weeklyCompletions.reduce(
                (total, day) => total + day.count,
                0
              ))} completed
            </span>
          </div>

          {loading ? (
            <div className="tf-chart-message">Loading weekly analytics...</div>
          ) : error ? (
            <div className="tf-chart-message">Weekly analytics unavailable.</div>
          ) : !hasTasks ? (
            <div className="tf-chart-message">
              Create a task to start tracking your productivity.
            </div>
          ) : !hasWeeklyCompletions ? (
            <div className="tf-chart-message">
              No tasks completed this week yet.
            </div>
          ) : (
            <div className="tf-weekly-chart" role="img" aria-label="Completed tasks by day this week">
              {weeklyCompletions.map(({ key, label, count }) => (
                <div
                  className="tf-chart-day"
                  key={key}
                  aria-label={`${label}: ${count} completed`}
                >
                  <span className="tf-chart-count">{count || ""}</span>
                  <div className="tf-chart-track">
                    <div
                      className="tf-chart-bar"
                      style={{
                        height: `${count === 0
                          ? 0
                          : Math.max(8, (count / maxWeeklyCompletions) * 100)}%`
                      }}
                    />
                  </div>
                  <span className="tf-chart-label">{label}</span>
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
              <p>Keep track of everything you need to do.</p>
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
              <p>Create a new task or change your search/filter.</p>
              <button
                className="tf-primary-btn"
                onClick={openCreateForm}
              >
                <Plus size={18} />
                Create Your First Task
              </button>
            </div>
          ) : (
            <div className="tf-task-list">
              {filteredTasks.map((task) => (
                <article className="tf-task-card" key={task._id}>

                  <div className="tf-task-top">
                    <div className="tf-task-details">
                      <h3>{task.title}</h3>
                      <p>{task.description || "No description added."}</p>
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
                        {new Date(task.dueDate).toLocaleDateString()}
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
      </main>

      {/* CREATE / EDIT MODAL */}
      {showForm && (
        <div className="tf-modal-overlay">
          <div className="tf-modal">

            <div className="tf-modal-header">
              <div>
                <h2>{editingId ? "Edit Task" : "Create New Task"}</h2>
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
