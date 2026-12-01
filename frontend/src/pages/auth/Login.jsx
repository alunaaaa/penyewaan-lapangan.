
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const result = await login(email, password);

      if (!result.success) {
        setError(result.message);
        return;
      }

      navigate(`/${result.role}`);
    } catch (error) {
      setError(error.message || "Login gagal.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit}>
        <h1>Aplikasi Penyewaan Lapangan</h1>

        {error && <div className="alert-error">{error}</div>}

        <label>Username / Email</label>
        <input
          className="form-input"
          type="text"
          placeholder="Masukkan username atau email..."
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <label>Password</label>
        <input
          className="form-input"
          type="password"
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        <div style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          margin: "10px 0",
          fontSize: "8px"
        }}>
          <label style={{ margin: 0, textTransform: "none", fontWeight: 400 }}>
            <input type="checkbox" /> Ingat Saya
          </label>
          <a href="#" onClick={(e) => e.preventDefault()}>
            Lupa Password?
          </a>
        </div>

        <button
          type="submit"
          className="dark-button"
          disabled={loading}
        >
          {loading ? "Memproses..." : "Masuk / Login →"}
        </button>

        <div className="auth-footer">
          Belum punya akun? <Link to="/register">Daftar di sini</Link>
        </div>
      </form>
    </main>
  );
}
