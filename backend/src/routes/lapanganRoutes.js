
const express = require("express");
const router = express.Router();

const controller = require("../controllers/lapanganController");
const upload = require("../middleware/upload");

const {
  verifyToken,
  verifyRole,
} = require("../middleware/authMiddleware");

// Semua role yang login boleh melihat lapangan
router.get("/", verifyToken, controller.getAll);

// Hanya admin yang boleh mengelola lapangan
router.post(
  "/",
  verifyToken,
  verifyRole("admin"),
  upload.single("gambar"),
  controller.create
);

router.put(
  "/:id",
  verifyToken,
  verifyRole("admin"),
  upload.single("gambar"),
  controller.update
);

router.delete("/:id", verifyToken, verifyRole("admin"), controller.remove);

module.exports = router;
