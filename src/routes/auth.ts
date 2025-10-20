import { Router } from "express";
import { login, verificarToken } from "../controllers/authController.js";
import { authenticateToken } from "../middleware/auth.js";

const router = Router();
router.post("/login", login);
router.get("/verificar", authenticateToken, verificarToken);
export default router;
