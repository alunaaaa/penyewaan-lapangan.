
const express = require("express");
const router = express.Router();

const controller = require("../controllers/laporanController");
const {
  verifyToken,
  verifyRole,
} = require("../middleware/authMiddleware");

router.get(
  "/pendapatan",
  verifyToken,
  verifyRole("admin"),
  controller.getRekapPendapatan
);

module.exports = router;
