import type { Response } from "express";
import type { Timestamp } from "firebase-admin/firestore";
import { db } from "../config/firebase.js";
import type { AuthRequest } from "../middleware/auth.js";

/** Firestore record */
type NoticiaRecord = {
  titulo: string;
  contenido: string; // guardamos Markdown
  resumen: string;
  autor: string;
  publicada: boolean;
  fechaCreacion: Timestamp | Date;
  fechaActualizacion: Timestamp | Date;
  imagen?: string;   // URL imagen
  archivo?: string;  // URL PDF
};

/** API response */
export type Noticia = {
  id: string;
  titulo: string;
  contenido: string;
  resumen: string;
  autor: string;
  publicada: boolean;
  fechaCreacion: Date;
  fechaActualizacion: Date;
  imagen?: string;
  archivo?: string;
};

const noticiasCollection =
  db.collection("noticias") as FirebaseFirestore.CollectionReference<NoticiaRecord>;

const toDate = (v: Timestamp | Date): Date => (v instanceof Date ? v : v.toDate());
const isNonEmptyString = (x: unknown): x is string =>
  typeof x === "string" && x.trim() !== "";

function mapDoc(docSnap: FirebaseFirestore.QueryDocumentSnapshot<NoticiaRecord>): Noticia {
  const d = docSnap.data();
  return {
    id: docSnap.id,
    titulo: d.titulo,
    contenido: d.contenido,
    resumen: d.resumen,
    autor: d.autor,
    publicada: d.publicada,
    fechaCreacion: toDate(d.fechaCreacion),
    fechaActualizacion: toDate(d.fechaActualizacion),
    ...(isNonEmptyString(d.imagen) ? { imagen: d.imagen } : {}),
    ...(isNonEmptyString(d.archivo) ? { archivo: d.archivo } : {}),
  };
}

export const obtenerNoticias = async (_req: AuthRequest, res: Response) => {
  try {
    const snap = await noticiasCollection
      .where("publicada", "==", true)
      .orderBy("fechaCreacion", "desc")
      .get();
    return res.json(snap.docs.map(mapDoc));
  } catch {
    // Fallback si falta índice compuesto: sin orderBy y ordenamos en memoria
    try {
      const s2 = await noticiasCollection.where("publicada", "==", true).get();
      const out = s2.docs
        .map(mapDoc)
        .sort((a, b) => b.fechaCreacion.getTime() - a.fechaCreacion.getTime());
      return res.json(out);
    } catch (e2) {
      console.error("Error al obtener noticias:", e2);
      return res.status(500).json({ mensaje: "Error al obtener noticias" });
    }
  }
};

export const obtenerNoticia = async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params?.id;
    if (!isNonEmptyString(id))
      return res.status(400).json({ mensaje: "Parámetro 'id' inválido" });

    const docSnap = await noticiasCollection.doc(id).get();
    if (!docSnap.exists) return res.status(404).json({ mensaje: "Noticia no encontrada" });

    return res.json(mapDoc(docSnap as any));
  } catch (error) {
    console.error("Error al obtener noticia:", error);
    return res.status(500).json({ mensaje: "Error al obtener noticia" });
  }
};

export const crearNoticia = async (req: AuthRequest, res: Response) => {
  try {
    const { titulo, contenido, resumen, imagen, archivo } = (req.body ?? {}) as {
      titulo?: string; contenido?: string; resumen?: string; imagen?: string; archivo?: string;
    };

    if (!isNonEmptyString(titulo) || !isNonEmptyString(contenido) || !isNonEmptyString(resumen)) {
      return res.status(400).json({ mensaje: "Título, contenido y resumen son requeridos" });
    }

    const now = new Date();
    const toSave: NoticiaRecord = {
      titulo,
      contenido, // Markdown
      resumen,
      autor: req.user?.email ?? "Desconocido",
      publicada: true,
      fechaCreacion: now,
      fechaActualizacion: now,
      ...(isNonEmptyString(imagen) ? { imagen } : {}),
      ...(isNonEmptyString(archivo) ? { archivo } : {}),
    };

    const docRef = await noticiasCollection.add(toSave);
    const createdSnap = await docRef.get();
    return res.status(201).json({
      mensaje: "Noticia creada exitosamente",
      id: docRef.id,
      noticia: mapDoc(createdSnap as any),
    });
  } catch (error) {
    console.error("Error al crear noticia:", error);
    return res.status(500).json({ mensaje: "Error al crear noticia" });
  }
};

export const actualizarNoticia = async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params?.id;
    if (!isNonEmptyString(id))
      return res.status(400).json({ mensaje: "Parámetro 'id' inválido" });

    const docSnap = await noticiasCollection.doc(id).get();
    if (!docSnap.exists) return res.status(404).json({ mensaje: "Noticia no encontrada" });

    const { titulo, contenido, resumen, imagen, archivo, publicada } = (req.body ?? {}) as {
      titulo?: string; contenido?: string; resumen?: string; imagen?: string; archivo?: string; publicada?: boolean;
    };

    const update: Partial<Omit<NoticiaRecord, "fechaCreacion">> & { fechaActualizacion: Date } = {
      fechaActualizacion: new Date(),
    };

    if (isNonEmptyString(titulo)) update.titulo = titulo;
    if (isNonEmptyString(contenido)) update.contenido = contenido;
    if (isNonEmptyString(resumen)) update.resumen = resumen;
    if (typeof publicada === "boolean") update.publicada = publicada;

    if (typeof imagen === "string") update.imagen = isNonEmptyString(imagen) ? imagen : undefined;
    if (typeof archivo === "string") update.archivo = isNonEmptyString(archivo) ? archivo : undefined;

    await noticiasCollection.doc(id).update(update);
    return res.json({ mensaje: "Noticia actualizada exitosamente" });
  } catch (error) {
    console.error("Error al actualizar noticia:", error);
    return res.status(500).json({ mensaje: "Error al actualizar noticia" });
  }
};

export const eliminarNoticia = async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params?.id;
    if (!isNonEmptyString(id))
      return res.status(400).json({ mensaje: "Parámetro 'id' inválido" });

    const docSnap = await noticiasCollection.doc(id).get();
    if (!docSnap.exists) return res.status(404).json({ mensaje: "Noticia no encontrada" });

    await noticiasCollection.doc(id).delete();
    return res.json({ mensaje: "Noticia eliminada exitosamente" });
  } catch (error) {
    console.error("Error al eliminar noticia:", error);
    return res.status(500).json({ mensaje: "Error al eliminar noticia" });
  }
};
