export interface Noticia {
  id: string;
  titulo: string;
  contenido: string;
  resumen: string;
  autor: string;
  fechaCreacion: Date;
  fechaActualizacion: Date;
  publicada: boolean;
  imagen?: string; 
}

export interface Usuario {
  email: string;
  nombre: string;
  role: string;
}
