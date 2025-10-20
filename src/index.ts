import "dotenv/config";
import express from "express";
import type { NextFunction, Request, Response } from "express";
import cors from "cors";
import path from "node:path";

import authRoutes from "./routes/auth.js";
import noticiasRoutes from "./routes/noticias.js";
import uploadsRoutes from "./routes/uploads.js";

const app = express();

app.use(cors({
  origin: ["http://localhost:3000"],
  methods: ["GET","POST","PUT","DELETE","OPTIONS"],
  allowedHeaders: ["Content-Type","Authorization"],
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// servir archivos subidos
app.use("/uploads", express.static(path.resolve("uploads")));

// rutas
app.use("/api/auth", authRoutes);
app.use("/api/noticias", noticiasRoutes);
app.use("/api/uploads", uploadsRoutes);

app.get("/api/health", (_req, res) => res.json({ ok: true }));

app.use((_req, res) => res.status(404).json({ mensaje: "Not found" }));
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  const isSyntax = err instanceof SyntaxError && (err as any).status === 400;
  if (isSyntax) return res.status(400).json({ mensaje: "JSON inválido" });
  console.error("[SERVER ERROR]", err);
  return res.status(500).json({ mensaje: "Error en el servidor" });
});

const PORT = Number(process.env.PORT ?? 5000);
app.listen(PORT, () => console.log(`API on http://localhost:${PORT}`));

export default app;
