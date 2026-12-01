
import { useEffect, useMemo, useState } from "react";
import { Search, Users, Plus, Pencil, Trash2, X } from "lucide-react";
import PageHeader from "../../components/PageHeader";
import { api } from "../../api/client";

const formAwal = { nama: "", username: "", email: "", no_hp: "", password: "", role: "penyewa" };

export default function UserAdmin() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("Semua");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(formAwal);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    muatUsers();
  }, []);

  async function muatUsers() {
    try {
      setLoading(true);
      setError("");
      const response = await api.get("/users");
      setUsers(Array.isArray(response) ? response : []);
    } catch (err) {
      setError(err.message || "Gagal mengambil data pengguna.");
    } finally {
      setLoading(false);
    }
  }

  function bukaTambah() {
    setEditId(null);
    setForm(formAwal);
    setError("");
    setShowForm(true);
  }

  function bukaEdit(user) {
    if (user.role === "admin") return;
    setEditId(user.id);
    setForm({ nama: user.nama || "", username: user.username || "", email: user.email || "", no_hp: user.no_hp || "", password: "", role: user.role || "penyewa" });
    setError("");
    setShowForm(true);
  }

  function tutupForm() {
    if (saving) return;
    setShowForm(false);
    setEditId(null);
    setForm(formAwal);
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    try {
      setSaving(true);
      setError("");
      const payload = { ...form };
      if (editId && !payload.password) delete payload.password;

      if (editId) {
        await api.put(`/users/${editId}`, payload);
        setMessage("Data pengguna berhasil diperbarui.");
      } else {
        await api.post("/users", payload);
        setMessage("Pengguna berhasil ditambahkan.");
      }

      setShowForm(false);
      setEditId(null);
      setForm(formAwal);
      await muatUsers();
    } catch (err) {
      setError(err.message || "Gagal menyimpan pengguna.");
    } finally {
      setSaving(false);
    }
  }

  async function handleHapus(user) {
    if (user.role === "admin") return;
    if (!window.confirm(`Yakin ingin menghapus akun ${user.nama}?`)) return;

    try {
      setError("");
      setMessage("");
      await api.delete(`/users/${user.id}`);
      setMessage("Pengguna berhasil dihapus.");
      await muatUsers();
    } catch (err) {
      setError(err.message || "Gagal menghapus pengguna.");
    }
  }

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return users.filter((user) => {
      const cocokCari = [user.nama, user.email, user.no_hp, user.username].some((value) => (value || "").toLowerCase().includes(keyword));
      return cocokCari && (role === "Semua" || user.role === role);
    });
  }, [users, search, role]);

  const roleLabel = (value) => ({ admin: "Admin", petugas: "Petugas", penyewa: "Penyewa" }[value] || value || "-");

  return (
    <div className="admin-module-user">
      <PageHeader title="DATA PENGGUNA" description="Kelola akun Admin, Petugas, dan Penyewa." />

      <section className="content-card">
        <div className="filter-toolbar">
          <div className="user-search">
            <Search size={17} />
            <input type="search" className="form-input" placeholder="Cari nama, email, username, atau nomor telepon..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>

          <select className="form-select role-filter" value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="Semua">Semua Role</option>
            <option value="penyewa">Penyewa</option>
            <option value="petugas">Petugas</option>
            <option value="admin">Admin</option>
          </select>

          <button type="button" className="dark-button" onClick={bukaTambah}>
            <Plus size={16} /> Tambah Pengguna
          </button>
        </div>

        {message && <p className="admin-success">{message}</p>}
        {error && !showForm && <p className="admin-form-error">{error}</p>}

        <div className="table-heading">
          <div>
            <h2>Daftar Pengguna</h2>
            <p>{filtered.length} pengguna ditemukan</p>
          </div>
        </div>

        {loading ? (
          <div className="empty-state">Memuat data pengguna...</div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <Users size={40} />
            <h3>{search || role !== "Semua" ? "Pengguna tidak ditemukan" : "Belum ada data pengguna"}</h3>
            <p>{search || role !== "Semua" ? "Coba ubah pencarian atau filter role." : "Akun yang terdaftar akan ditampilkan di sini."}</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr><th>No</th><th>Nama Pengguna</th><th>Username</th><th>Email</th><th>Nomor Telepon</th><th>Role</th><th>Aksi</th></tr>
              </thead>
              <tbody>
                {filtered.map((user, index) => (
                  <tr key={user.id}>
                    <td>{index + 1}</td>
                    <td><strong>{user.nama || "-"}</strong></td>
                    <td>{user.username || "-"}</td>
                    <td>{user.email || "-"}</td>
                    <td>{user.no_hp || "-"}</td>
                    <td><span className="status">{roleLabel(user.role)}</span></td>
                    <td>
                      {user.role !== "admin" ? (
                        <div className="user-action-buttons">
                          <button type="button" className="btn-edit" title="Edit" onClick={() => bukaEdit(user)}><Pencil size={16} /></button>
                          <button type="button" className="btn-delete" title="Hapus" onClick={() => handleHapus(user)}><Trash2 size={16} /></button>
                        </div>
                      ) : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {showForm && (
        <div onClick={tutupForm} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", padding: "16px", zIndex: 9999 }}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: "#fff", width: "100%", maxWidth: "600px", maxHeight: "90vh", overflowY: "auto", padding: "20px", border: "1px solid #d7d9e1" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "18px" }}>
              <div>
                <h2>{editId ? "Edit Pengguna" : "Tambah Pengguna"}</h2>
                <p>Isi informasi akun pengguna.</p>
              </div>
              <button type="button" onClick={tutupForm} disabled={saving} style={{ border: 0, background: "none", cursor: "pointer" }}><X size={21} /></button>
            </div>

            {error && <p className="admin-form-error">{error}</p>}

            <form onSubmit={handleSubmit}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <label className="form-label">Nama Lengkap
                  <input className="form-input" name="nama" value={form.nama} onChange={handleChange} required />
                </label>
                <label className="form-label">Username
                  <input className="form-input" name="username" value={form.username} onChange={handleChange} required />
                </label>
                <label className="form-label">Email
                  <input type="email" className="form-input" name="email" value={form.email} onChange={handleChange} required />
                </label>
                <label className="form-label">Nomor Telepon
                  <input className="form-input" name="no_hp" value={form.no_hp} onChange={handleChange} required />
                </label>
                <label className="form-label">Password {editId && "(Kosongkan jika tidak diubah)"}
                  <input type="password" className="form-input" name="password" value={form.password} onChange={handleChange} required={!editId} minLength={8} autoComplete="new-password" />
                </label>
                <label className="form-label">Role Pengguna
                  <select className="form-select" name="role" value={form.role} onChange={handleChange}>
                    <option value="penyewa">Penyewa</option>
                    <option value="petugas">Petugas</option>
                  </select>
                </label>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "20px" }}>
                <button type="button" className="dark-button" onClick={tutupForm} disabled={saving}>Batal</button>
                <button type="submit" className="dark-button" disabled={saving}>{saving ? "Menyimpan..." : editId ? "Simpan Perubahan" : "Tambah Pengguna"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
