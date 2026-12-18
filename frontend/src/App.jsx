
import { useCallback, useState } from "react";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import "./App.css";

function App() {
  const [token, setToken] = useState(
    localStorage.getItem("token")
  );

  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user")) || null;
    } catch {
      return null;
    }
  });

  const [page, setPage] = useState("login");

  // Called after successful login or registration
  const handleAuthSuccess = (data) => {
    localStorage.setItem("token", data.token);
    localStorage.setItem("user", JSON.stringify(data.user));

    setToken(data.token);
    setUser(data.user);
  };

  // Logout user
  const handleLogout = useCallback(() => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setToken(null);
    setUser(null);
    setPage("login");
  }, []);

  // Show dashboard after login
  if (token && user) {
    return (
      <Dashboard
        user={user}
        onLogout={handleLogout}
      />
    );
  }

  // Show registration page
  if (page === "register") {
    return (
      <Register
        onRegister={handleAuthSuccess}
        onLoginClick={() => setPage("login")}
      />
    );
  }

  // Show login page
  return (
    <Login
      onLogin={handleAuthSuccess}
      onRegisterClick={() => setPage("register")}
    />
  );
}

export default App;