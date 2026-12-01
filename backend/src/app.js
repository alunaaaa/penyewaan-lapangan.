
const express = require("express");
const cors = require("cors");
const path = require("path");

const app = express();

// IMPORT ROUTES
const authRoutes = require("./routes/authRoutes");
const jenisLapanganRoutes = require("./routes/jenisLapanganRoutes");
const lapanganRoutes = require("./routes/lapanganRoutes");
const tarifRoutes = require("./routes/tarifRoutes");
const userRoutes = require("./routes/userRoutes");
const laporanRoutes = require("./routes/laporanRoutes");
const auditLogRoutes = require("./routes/auditLogRoutes");
const bookingRoutes = require("./routes/bookingRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");

// MIDDLEWARE CORS
app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
  })
);

// MIDDLEWARE BODY PARSER
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// AKSES FOLDER FOTO UPLOADS
app.use(
  "/uploads",
  express.static(path.join(__dirname, "../uploads"))
);

// API ROUTES
app.use("/api/auth", authRoutes);
app.use("/api/jenis-lapangan", jenisLapanganRoutes);
app.use("/api/lapangan", lapanganRoutes);
app.use("/api/tarif", tarifRoutes);
app.use("/api/users", userRoutes);
app.use("/api/laporan", laporanRoutes);
app.use("/api/audit-log", auditLogRoutes);
app.use("/api/booking", bookingRoutes);
app.use("/api/dashboard", dashboardRoutes);

// API UTAMA
app.get("/", (req, res) => {
  res.json({
    message: "API Penyewaan Lapangan berhasil berjalan",
  });
});

module.exports = app;
