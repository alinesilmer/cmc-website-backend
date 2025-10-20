// src/services/auth.service.ts
import type { Request, Response } from "express";
import { compare } from "bcryptjs";
import jwt from "jsonwebtoken";
import { db } from "../config/firebase.js";

type Role = "admin" | "editor" | "user";

type UsuarioRecord = {
  email: string;
  nombre: string;
  role: Role;
  passwordHash: string;
};
type UsuarioPublic = { id: string; email: string; nombre: string; role: Role };
type LoginBody = { email?: string; password?: string };

const USERS_COL =
  db.collection("usuarios") as FirebaseFirestore.CollectionReference<UsuarioRecord>;

function signToken(payload: { uid: string; email: string; role: Role }): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("Missing env JWT_SECRET");
  return jwt.sign(payload, secret, { expiresIn: "2h" });
}

export async function login(req: Request<unknown, unknown, LoginBody>, res: Response) {
  try {
    const { email, password } = req.body ?? {};
    if (!email || !password) return res.status(400).json({ mensaje: "Email y password requeridos" });

    const snap = await USERS_COL.where("email", "==", email).limit(1).get();
    const first = snap.docs[0];
    if (!first) return res.status(401).json({ mensaje: "Credenciales inválidas" });

    const u = first.data();                 
    const ok = await compare(password, u.passwordHash);
    if (!ok) return res.status(401).json({ mensaje: "Credenciales inválidas" });

    const token = signToken({ uid: first.id, email: u.email, role: u.role });
    const user: UsuarioPublic = { id: first.id, email: u.email, nombre: u.nombre, role: u.role };
    return res.json({ token, user });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Error en el servidor";
    console.error("[LOGIN ERROR]", e);
    return res.status(500).json({ mensaje: msg });
  }
}
