/**
 * Actualiza la contraseña del usuario administrador en la BD.
 * Útil si el admin ya fue creado con una contraseña anterior.
 * Ejecutar desde la raíz del backend: node src/scripts/actualizar-password-admin.js
 */
import { config } from "dotenv";
import bcrypt from "bcryptjs";

config();

const { conexion } = await import("../conexion.js");
const { default: Usuario } = await import("../models/Usuario.js");

async function main() {
  try {
    await conexion.authenticate();
    const doc = process.env.DOCUMENT_ADMIN;
    const newPass = process.env.PASSWORD_ADMIN;
    if (!doc || !newPass) {
      console.error("Falta DOCUMENT_ADMIN o PASSWORD_ADMIN en .env");
      process.exit(1);
    }
    const hash = bcrypt.hashSync(newPass, 10);
    const [n] = await Usuario.update(
      { password: hash },
      { where: { Documento: doc } }
    );
    console.log(
      n
        ? "Contraseña del administrador actualizada correctamente."
        : "No se encontró ningún usuario con ese Documento."
    );
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  } finally {
    process.exit(0);
  }
}

main();
