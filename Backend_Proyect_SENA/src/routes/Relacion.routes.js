import express from "express";
import {
  asignarInstructorAFichas,
  obtenerRelaciones,
  crearRelacionManual,
  uploadFichasInstructores,
} from "../controllers/Formacion/Relacion.controllers.js";
import { rutaProtegida } from "../middlewares/ValidarToken.js";
import uploadExcel from "../middlewares/UploadExcel.js";

const Relacion = express.Router();

Relacion.post("/asignar-fichas", rutaProtegida, asignarInstructorAFichas);
Relacion.get("/obtener-relaciones", rutaProtegida, obtenerRelaciones);

Relacion.get("/fichas-instructores", rutaProtegida, obtenerRelaciones);
Relacion.post("/fichas-instructores", rutaProtegida, crearRelacionManual);

Relacion.post(
  "/upload-fichas-instructores",
  rutaProtegida,
  uploadExcel.single("file"),
  uploadFichasInstructores
);

export default Relacion;
