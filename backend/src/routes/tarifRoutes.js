
const express = require("express");
const router = express.Router();

const controller = require("../controllers/tarifController");

const {
  verifyToken,
  verifyRole,
} = require("../middleware/authMiddleware");

// Semua pengguna login boleh melihat tarif
router.get("/", verifyToken, controller.getAll);

// Hanya admin boleh mengelola tarif
router.post("/", verifyToken, verifyRole("admin"), controller.create);

router.put("/:id", verifyToken, verifyRole("admin"), controller.update);

router.delete("/:id", verifyToken, verifyRole("admin"), controller.remove);

module.exports = router;
