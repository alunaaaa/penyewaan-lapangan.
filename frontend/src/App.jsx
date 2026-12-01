
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./routes/ProtectedRoute";
import AppLayout from "./components/AppLayout";

// AUTH
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";

// PENYEWA
import DashboardPenyewa from "./pages/penyewa/Dashboard";
import Jadwal from "./pages/penyewa/Jadwal";
import BuatBooking from "./pages/penyewa/BuatBooking";
import BookingSaya from "./pages/penyewa/BookingSaya";

// PETUGAS
import DashboardPetugas from "./pages/petugas/Dashboard";
import JadwalLapangan from "./pages/petugas/JadwalLapangan";
import BookingPetugas from "./pages/petugas/Booking";
import TambahBooking from "./pages/petugas/TambahBooking";
import DetailBookingPetugas from "./pages/petugas/DetailBooking";
import { BuktiBookingPetugas } from "./pages/petugas/TransaksiPetugas";

// ADMIN
import DashboardAdmin from "./pages/admin/Dashboard";
import JenisLapangan from "./pages/admin/JenisLapangan";
import Lapangan from "./pages/admin/Lapangan";
import FormLapangan from "./pages/admin/FormLapangan";
import Tarif from "./pages/admin/Tarif";
import User from "./pages/admin/User";
import RekapPendapatan from "./pages/admin/RekapPendapatan";
import AuditLog from "./pages/admin/AuditLog";

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* AUTH */}
          <Route
            path="/"
            element={<Navigate to="/login" replace />}
          />

          <Route
            path="/login"
            element={<Login />}
          />

          <Route
            path="/register"
            element={<Register />}
          />

          {/* PENYEWA */}
          <Route
            element={
              <ProtectedRoute allowedRoles={["penyewa"]} />
            }
          >
            <Route element={<AppLayout />}>
              <Route
                path="/penyewa"
                element={<DashboardPenyewa />}
              />

              <Route
                path="/penyewa/jadwal"
                element={<Jadwal />}
              />

              <Route
                path="/penyewa/buat-booking"
                element={<BuatBooking />}
              />

              <Route
                path="/penyewa/riwayat"
                element={<BookingSaya />}
              />
            </Route>
          </Route>

          {/* PETUGAS */}
          <Route
            element={
              <ProtectedRoute allowedRoles={["petugas"]} />
            }
          >
            <Route element={<AppLayout />}>
              <Route
                path="/petugas"
                element={<DashboardPetugas />}
              />

              <Route
                path="/petugas/jadwal"
                element={<JadwalLapangan />}
              />

              <Route
                path="/petugas/booking"
                element={<BookingPetugas />}
              />

              <Route
                path="/petugas/tambah-booking"
                element={<TambahBooking />}
              />

              {/* DETAIL BOOKING */}
              <Route
                path="/petugas/booking/:id"
                element={<DetailBookingPetugas />}
              />

              {/* KONFIRMASI DAN DETAIL BOOKING */}
              <Route
                path="/petugas/konfirmasi/:id"
                element={<DetailBookingPetugas />}
              />

              {/* BUKTI BOOKING */}
              <Route
                path="/petugas/bukti/:id"
                element={<BuktiBookingPetugas />}
              />
            </Route>
          </Route>

          {/* ADMIN */}
          <Route
            element={
              <ProtectedRoute allowedRoles={["admin"]} />
            }
          >
            <Route element={<AppLayout />}>
              <Route
                path="/admin"
                element={<DashboardAdmin />}
              />

              <Route
                path="/admin/jenis-lapangan"
                element={<JenisLapangan />}
              />

              <Route
                path="/admin/lapangan"
                element={<Lapangan />}
              />

              <Route
                path="/admin/lapangan/tambah"
                element={<FormLapangan />}
              />

              <Route
                path="/admin/lapangan/edit/:id"
                element={<FormLapangan />}
              />

              <Route
                path="/admin/tarif"
                element={<Tarif />}
              />

              <Route
                path="/admin/user"
                element={<User />}
              />

              <Route
                path="/admin/pendapatan"
                element={<RekapPendapatan />}
              />

              <Route
                path="/admin/audit-log"
                element={<AuditLog />}
              />
            </Route>
          </Route>

          {/* ROUTE TIDAK DITEMUKAN */}
          <Route
            path="*"
            element={<Navigate to="/" replace />}
          />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
