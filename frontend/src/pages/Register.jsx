
import { useState } from "react";
import API from "../services/api";
import { UserPlus, Mail, Lock, User } from "lucide-react";

function Register({ onRegister, onLoginClick }) {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: ""
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (form.password !== form.confirmPassword) {
      return setError("Passwords do not match");
    }

    if (form.password.length < 12 ||
        form.password.length > 128 ||
        !/[a-z]/.test(form.password) ||
        !/[A-Z]/.test(form.password) ||
        !/[0-9]/.test(form.password) ||
        !/[^A-Za-z0-9\s]/.test(form.password)) {
      return setError(
        "Password must be 12-128 characters and include uppercase and lowercase letters, a number, and a symbol"
      );
    }

    try {
      setLoading(true);

      const response = await API.post("/auth/register", {
        name: form.name,
        email: form.email,
        password: form.password
      });

      onRegister(response.data);

    } catch (err) {
      setError(
        err.response?.data?.message || "Registration failed"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-icon">
          <UserPlus size={28} />
        </div>

        <h1>Create Account</h1>
        <p>Join TaskFlow and organize your work smarter.</p>

        {error && <div className="auth-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <label>Full Name</label>
          <div className="auth-input">
            <User size={18} />
            <input
              name="name"
              placeholder="Enter your name"
              value={form.name}
              onChange={handleChange}
              required
            />
          </div>

          <label>Email Address</label>
          <div className="auth-input">
            <Mail size={18} />
            <input
              type="email"
              name="email"
              placeholder="Enter your email"
              value={form.email}
              onChange={handleChange}
              required
            />
          </div>

          <label>Password</label>
          <div className="auth-input">
            <Lock size={18} />
            <input
              type="password"
              name="password"
              placeholder="12-128 characters"
              value={form.password}
              onChange={handleChange}
              required
              minLength={12}
              maxLength={128}
            />
          </div>

          <label>Confirm Password</label>
          <div className="auth-input">
            <Lock size={18} />
            <input
              type="password"
              name="confirmPassword"
              placeholder="Confirm your password"
              value={form.confirmPassword}
              onChange={handleChange}
              required
            />
          </div>

          <button
            type="submit"
            className="auth-button"
            disabled={loading}
          >
            {loading ? "Creating Account..." : "Create Account"}
          </button>
        </form>

        <div className="auth-footer">
          Already have an account?{" "}
          <button onClick={onLoginClick}>Login</button>
        </div>
      </div>
    </div>
  );
}

export default Register;
