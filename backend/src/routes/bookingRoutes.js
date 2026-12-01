
const express = require("express");
const router = express.Router();

const bookingController = require("../controllers/bookingController");

const {
  verifyToken,
  verifyRole,
} = require("../middleware/authMiddleware");

// ==========================================
// ROUTE PETUGAS
// ==========================================

// MEMBUAT BOOKING ATAS NAMA PELANGGAN
router.post(
  "/petugas",
  verifyToken,
  verifyRole("petugas"),
  bookingController.createBookingPetugas
);

// MELIHAT SEMUA BOOKING
router.get(
  "/petugas",
  verifyToken,
  verifyRole("petugas"),
  bookingController.getAllBookings
);

// MELIHAT DETAIL BOOKING
router.get(
  "/petugas/:id",
  verifyToken,
  verifyRole("petugas"),
  bookingController.getBookingById
);

// KONFIRMASI PEMBAYARAN TUNAI
router.put(
  "/petugas/:id/konfirmasi",
  verifyToken,
  verifyRole("petugas"),
  bookingController.konfirmasiPembayaran
);

// MEMBATALKAN BOOKING OLEH PETUGAS
router.put(
  "/petugas/:id/batal",
  verifyToken,
  verifyRole("petugas"),
  bookingController.batalkanBookingPetugas
);

// MENYELESAIKAN BOOKING
router.put(
  "/petugas/:id/selesai",
  verifyToken,
  verifyRole("petugas"),
  bookingController.selesaikanBooking
);

// ==========================================
// ROUTE PENYEWA
// ==========================================

// MEMBUAT BOOKING MANDIRI
router.post(
  "/",
  verifyToken,
  verifyRole("penyewa"),
  bookingController.createBooking
);

// MELIHAT JADWAL LAPANGAN
router.get(
  "/jadwal",
  verifyToken,
  verifyRole("penyewa"),
  bookingController.getJadwal
);

// MELIHAT BOOKING MILIK PENYEWA
router.get(
  "/saya",
  verifyToken,
  verifyRole("penyewa"),
  bookingController.getBookingSaya
);

// MEMBATALKAN BOOKING PENYEWA
router.put(
  "/:id/batal",
  verifyToken,
  verifyRole("penyewa"),
  bookingController.batalkanBooking
);

module.exports = router;
