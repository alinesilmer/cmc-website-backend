import { Router } from "express";
import {
  obtenerNoticias,
  obtenerNoticia,
  crearNoticia,
  actualizarNoticia,
  eliminarNoticia,
} from "../controllers/noticiasController.js";
import { authenticateToken } from "../middleware/auth.js";

const router = Router();

router.get("/", obtenerNoticias);
router.get("/:id", obtenerNoticia);
router.post("/", authenticateToken, crearNoticia);
router.put("/:id", authenticateToken, actualizarNoticia);
router.delete("/:id", authenticateToken, eliminarNoticia);

export default router;
