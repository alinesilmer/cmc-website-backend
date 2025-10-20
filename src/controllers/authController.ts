// src/controllers/authController.ts
import type { Request, Response } from "express";
import jwt, { type Secret } from "jsonwebtoken";
import { requireEnv } from "../utils/env.js";
import type { Role } from "../middleware/auth.js";

const JWT_SECRET: Secret = requireEnv("JWT_SECRET");

const DEV_EMAIL = process.env.DEV_ADMIN_EMAIL ?? "admin@colegiomedico.com";
const DEV_PASSWORD = process.env.DEV_ADMIN_PASSWORD ?? "admin123";
const DEV_NOMBRE = process.env.DEV_ADMIN_NOMBRE ?? "Administrador";
const DEV_ROLE: Role = "admin";

type LoginBody = { email?: string; password?: string };
type UsuarioPublic = { email: string; nombre: string; role: Role };

export async function login(
  req: Request<unknown, unknown, LoginBody>,
  res: Response
) {
  try {
    const body = req.body ?? {};
    const { email, password } = body;

    if (typeof email !== "string" || typeof password !== "string") {
      return res.status(400).json({ mensaje: "Email y password requeridos" });
    }

    // Dev auth (sin DB): compara en texto plano sólo para desarrollo
    if (email !== DEV_EMAIL || password !== DEV_PASSWORD) {
      return res.status(401).json({ mensaje: "Credenciales inválidas" });
    }

    const user: UsuarioPublic = { email: DEV_EMAIL, nombre: DEV_NOMBRE, role: DEV_ROLE };

    const token = jwt.sign(
      { id: "admin-1", email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: "24h" }
    );

    return res.json({ token, user });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Error en el servidor";
    console.error("[LOGIN ERROR]", e);
    return res.status(500).json({ mensaje: msg });
  }
}

export function verificarToken(req: Request, res: Response) {
  const user = (req as any).user as { id: string; email: string; role: Role } | undefined;
  if (!user) return res.status(401).json({ valido: false, mensaje: "Sin usuario" });
  return res.json({ valido: true, user });
}
