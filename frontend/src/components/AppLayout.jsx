
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const menus = {
 penyewa: [
  ["Dashboard", "/penyewa", "▦"],
  ["Jadwal", "/penyewa/jadwal", "▤"],
  ["Booking", "/penyewa/buat-booking", "▣"],
  ["Riwayat", "/penyewa/riwayat", "◷"],
],

  petugas: [
    ["Dashboard", "/petugas", "▦"],
    ["Jadwal", "/petugas/jadwal", "▤"],
    ["Booking", "/petugas/booking", "▣"],
    ["Buat Booking", "/petugas/tambah-booking", "＋"],
  ],

  admin: [
    ["Dashboard", "/admin", "▦"],
    ["Jenis Lapangan", "/admin/jenis-lapangan", "♧"],
    ["Lapangan", "/admin/lapangan", "◉"],
    ["Tarif", "/admin/tarif", "▣"],
    ["User", "/admin/user", "♙"],
    ["Rekap Pendapatan", "/admin/pendapatan", "▥"],
    ["Audit Log", "/admin/audit-log", "▤"],
  ],
};

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const role = user?.role;
  const items = menus[role] || [];

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-role-heading">{String(role || "").toUpperCase()} PANEL</div>
        <nav className="sidebar-nav">
          {items.map(([label, path, icon]) => (
            <NavLink
              key={label}
              to={path}
              end={path === `/${role}`}
              className={({ isActive }) =>
                `nav-item ${isActive ? "active" : ""}`
              }
            >
              <span className="nav-symbol">{icon}</span>
              {label}
            </NavLink>
          ))}
        </nav>

        <button className="logout-link" onClick={handleLogout}>
          ↪ Keluar
        </button>
      </aside>

      <main className="main-area">
        <section className="page-content">
          <Outlet />
        </section>
      </main>
    </div>
  );
}
