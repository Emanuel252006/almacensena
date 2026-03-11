/**
 * Crea el usuario administrador en la BD si no existe y le asigna todos los permisos.
 * Ejecutar desde la raíz del backend: node src/scripts/crear-admin-si-no-existe.js
 * Requiere en .env: DOCUMENT_ADMIN, PASSWORD_ADMIN
 */
import { config } from "dotenv";
import bcrypt from "bcryptjs";

config();

const { conexion } = await import("../conexion.js");
const { default: Usuario } = await import("../models/Usuario.js");
const { default: Rol } = await import("../models/Rol.js");
const { default: Estado } = await import("../models/Estado.js");
const { default: Permiso } = await import("../models/Permiso.js");
const { default: DetallePermiso } = await import("../models/DetallePermiso.js");

async function main() {
  try {
    await conexion.authenticate();
    const doc = process.env.DOCUMENT_ADMIN;
    const pass = process.env.PASSWORD_ADMIN;
    if (!doc || !pass) {
      console.error("Falta DOCUMENT_ADMIN o PASSWORD_ADMIN en .env");
      process.exit(1);
    }

    let admin = await Usuario.findOne({ where: { Documento: doc } });
    if (admin) {
      console.log("El usuario administrador ya existe. Puedes usar actualizar-password-admin.js para cambiar la contraseña.");
      process.exit(0);
      return;
    }

    const rolAdmin = await Rol.findOne({ where: { rolName: "ADMINISTRADOR" } });
    const estadoActivo = await Estado.findOne({ where: { estadoName: "ACTIVO" } });
    if (!rolAdmin || !estadoActivo) {
      console.error("Faltan Roles o Estados en la BD. Ejecuta primero el backend para que se creen (sync + seeds).");
      process.exit(1);
    }

    const hash = bcrypt.hashSync(pass, 10);
    await Usuario.create({
      Documento: doc,
      nombre: "Administrador sena",
      correo: "inventariodelmobiliario@gmail.com",
      password: hash,
      RolId: rolAdmin.id,
      EstadoId: estadoActivo.id,
    });
    console.log("Usuario administrador creado (Documento:", doc, ").");

    admin = await Usuario.findOne({ where: { Documento: doc } });
    const permisos = await Permiso.findAll();
    if (permisos.length > 0) {
      await DetallePermiso.bulkCreate(
        permisos.map((p) => ({ UsuarioId: admin.id, PermisoId: p.id }))
      );
      console.log("Permisos asignados al administrador.");
    }

    console.log("Listo. Inicia sesión con Documento:", doc, "y tu PASSWORD_ADMIN.");
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  } finally {
    process.exit(0);
  }
}

main();
