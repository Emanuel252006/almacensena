import express from "express";
import { rutaProtegida } from "../middlewares/ValidarToken.js";
import { validarPermiso } from "../middlewares/ValiadarPermisos.js";
import { getAllUnits, getUnitById } from '../controllers/Productos/UnidaddeMedida.controllers.js';

const UnidadMedidaRouter = express.Router();

// Lista de unidades: solo requiere estar autenticado (se usa para mostrar info en coordinador)
UnidadMedidaRouter.get('/units', rutaProtegida, getAllUnits);
UnidadMedidaRouter.get('/units/:id', rutaProtegida,validarPermiso('Obtener Unidades medida'), getUnitById);

export default UnidadMedidaRouter;