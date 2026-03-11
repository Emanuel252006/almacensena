import { Router } from "express";
import { login, logout, perfil } from "../controllers/Usuarios/Login.controllers.js";
import validarSchemas from "../middlewares/ValidarSchemas.js"
import { loginSchemas } from "../schemas/Login.schemas.js";
import { rutaProtegida } from "../middlewares/ValidarToken.js";

const LoginRouter = Router();
const FRONTEND_URL = "http://localhost:5173";

// Evitar 404 cuando algo hace GET /login (p. ej. navegación); el API es POST /login
LoginRouter.get("/login", (req, res) => res.redirect(FRONTEND_URL));

LoginRouter.post("/login", validarSchemas(loginSchemas), login);
LoginRouter.post("/logout", logout);
LoginRouter.get("/perfil", rutaProtegida, perfil);

export default LoginRouter;