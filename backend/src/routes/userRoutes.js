
const express = require("express");
const router = express.Router();

const controller = require("../controllers/userController");
const {
  verifyToken,
  verifyRole,
} = require("../middleware/authMiddleware");

router.use(verifyToken, verifyRole("admin"));

router.get("/", controller.getAll);
router.post("/", controller.create);
router.put("/:id", controller.update);
router.delete("/:id", controller.remove);

module.exports = router;
