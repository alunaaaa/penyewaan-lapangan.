
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    nama: "",
    username: "",
    email: "",
    nomor: "",
    password: "",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const result = await register(
        form.nama,
        form.username,
        form.email,
        form.password,
        form.nomor
      );

      if (!result.success) {
        setError(result.message);
        return;
      }

      navigate("/login");
    } catch (error) {
      setError(error.message || "Registrasi gagal.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit}>
        <h1>Daftar Akun Baru</h1>

        {error && <div className="alert-error">{error}</div>}

        <label>Nama Lengkap</label>
        <input
          className="form-input"
          name="nama"
          value={form.nama}
          onChange={handleChange}
          required
        />

        <label>Username</label>
        <input
          className="form-input"
          name="username"
          value={form.username}
          onChange={handleChange}
          required
        />

        <label>Alamat Email</label>
        <input
          className="form-input"
          type="email"
          name="email"
          value={form.email}
          onChange={handleChange}
          required
        />

        <label>Nomor HP / WhatsApp</label>
        <input
          className="form-input"
          name="nomor"
          value={form.nomor}
          onChange={handleChange}
          required
        />

        <label>Kata Sandi</label>
        <input
          className="form-input"
          type="password"
          name="password"
          value={form.password}
          onChange={handleChange}
          minLength={8}
          required
        />

        <button
          className="dark-button"
          type="submit"
          disabled={loading}
        >
          {loading ? "Memproses..." : "Daftar Sekarang →"}
        </button>

        <div className="auth-footer">
          Sudah punya akun? <Link to="/login">Masuk di sini</Link>
        </div>
      </form>
    </main>
  );
}
