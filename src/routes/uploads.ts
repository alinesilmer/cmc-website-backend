import { Router } from "express";
import multer from "multer";
import path from "node:path";
import fs from "node:fs";
import { authenticateToken } from "../middleware/auth.js";

const router = Router();

// Asegura carpeta
const uploadDir = path.resolve("uploads");
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    const base = path
      .basename(file.originalname, ext)
      .replace(/\s+/g, "-")
      .toLowerCase();
    cb(null, `${base}-${Date.now()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (_req, file, cb) => {
    const ok =
      /^image\/(png|jpe?g|webp|gif|svg\+xml)$/.test(file.mimetype) ||
      file.mimetype === "application/pdf";
    if (ok) return cb(null, true);
    return cb(new Error("Tipo de archivo no permitido (solo imágenes o PDF)"));
  },
});

// POST /api/uploads (campo "file")
router.post("/", authenticateToken, upload.single("file"), (req, res) => {
  const f = req.file;
  if (!f) return res.status(400).json({ mensaje: "Archivo requerido" });
  return res.status(201).json({
    url: `/uploads/${f.filename}`,
    mimetype: f.mimetype,
    filename: f.filename,
  });
});

export default router;
