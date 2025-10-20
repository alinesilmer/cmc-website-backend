// src/middleware/auth.ts
import type { Request, Response, NextFunction } from "express";
import jwt, { type Secret, type JwtPayload } from "jsonwebtoken";
import { requireEnv } from "../utils/env.js";

const JWT_SECRET: Secret = requireEnv("JWT_SECRET");

export type Role = "admin" | "editor" | "user";

export interface AuthRequest extends Request {
  user?: { id: string; email: string; role: Role };
}

interface JwtUserPayload extends JwtPayload {
  id: string;
  email: string;
  role: Role;
}

export function authenticateToken(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : undefined;

  if (!token) return res.status(401).json({ mensaje: "Token no proporcionado" });

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as JwtUserPayload;

    if (
      !decoded ||
      typeof decoded.id !== "string" ||
      typeof decoded.email !== "string" ||
      (decoded.role !== "admin" && decoded.role !== "editor" && decoded.role !== "user")
    ) {
      return res.status(403).json({ mensaje: "Token inválido" });
    }

    req.user = { id: decoded.id, email: decoded.email, role: decoded.role };
    return next();
  } catch {
    return res.status(403).json({ mensaje: "Token inválido" });
  }
}


export const isAdmin = (req: AuthRequest, res: Response, next: NextFunction) => {
  if (req.user?.role !== "admin") {
    return res.status(403).json({ mensaje: "Acceso denegado. Se requiere rol de administrador" })
  }
  next()
}
