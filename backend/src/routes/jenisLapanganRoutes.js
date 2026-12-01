
const express = require("express");
const router = express.Router();

const controller = require("../controllers/jenisLapanganController");

const {
  verifyToken,
  verifyRole,
} = require("../middleware/authMiddleware");

// Semua pengguna yang login boleh melihat jenis lapangan
router.get("/", verifyToken, controller.getAll);

// Hanya admin yang boleh mengelola jenis lapangan
router.post("/", verifyToken, verifyRole("admin"), controller.create);

router.put("/:id", verifyToken, verifyRole("admin"), controller.update);

router.delete("/:id", verifyToken, verifyRole("admin"), controller.remove);

module.exports = router;
