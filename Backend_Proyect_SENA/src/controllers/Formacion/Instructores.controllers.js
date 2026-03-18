import Estado from "../../models/Estado.js";
import Usuario from "../../models/Usuario.js";
import { Op } from "sequelize";
import Instructores from "../../models/Instructores.js";
import XLSX from "xlsx";

export const crearInstructor = async (req, res) => {
  try {
    const { nombre, correo, celular, EstadoId } = req.body;
    const UsuarioId = req.usuario.id;

    const consultaCorreo = await Instructores.findOne({ where: { correo } });
    if (consultaCorreo) {
      return res.status(400).json({ message: "El instructor con ese correo ya existe" });
    }

    const consultaCelular = await Instructores.findOne({
      where: {
        celular: celular,
      },
    });
    if (consultaCelular) {
      return res
        .status(400)
        .json({ message: "El celular ya está usado por otro usuario" });
    }
    const consultaEstado = await Estado.findByPk(EstadoId);
    if (!consultaEstado) {
      return res
        .status(400)
        .json({ message: "El estado especificado no existe" });
    }

    const nuevoInstructor = { nombre, correo, celular, EstadoId, UsuarioId};

    const instructorCreado = await Instructores.create(nuevoInstructor);

    res.status(201).json(instructorCreado);
  } catch (error) {
    console.error("Error al crear el instructor", error);
    res.status(500).json({ message: error.message });
  }
};
export const getAllInstructores = async (req, res) => {
  try {
    let instructores = await Instructores.findAll({
      atributes: null,
      include: [
        {
          model: Estado,
          attributes: ["estadoName"],
        },
        {
          model: Usuario,
          attributes: ["nombre"],
        },
      ],
    });

    res.status(200).json(instructores);
  } catch (error) {
    res.status(500).json(error);
  }
};

export const getInstructor = async (req, res) => {
  try {
    let instructor = await Instructores.findByPk(req.params.id);

    if (!instructor) {
      return res.status(404).json({ message: "No se encontró el instructor" });
    }

    res.status(200).json(instructor);
  } catch (error) {
    res.status(500).json(error);
  }
};

export const actualizarInstructor = async (req, res) => {
  try {
    const { id } = req.params;
    const { nombre, correo, celular, EstadoId } = req.body;
    const UsuarioId = req.usuario.id;

    const instructor = await Instructores.findByPk(id);

    if (!instructor) {
      return res.status(404).json({ message: "No se encontró el instructor" });
    }
    if (correo) {
      const consultaCorreo = await Instructores.findOne({
        where: { correo, id: { [Op.ne]: id } },
      });
      if (consultaCorreo) {
        return res
          .status(400)
          .json({ message: "El instructor con ese correo ya existe" });
      }
    }

    if (celular && celular !== instructor.celular) {
      const consultaCelular = await Instructores.findOne({
        where: { celular, id: { [Op.ne]: id } },
      });
      if (consultaCelular) {
        return res
          .status(400)
          .json({ message: "El celular ya está usado por otro usuario" });
      }
    }

    if (EstadoId) {
      const consultaEstado = await Estado.findByPk(EstadoId);
      if (!consultaEstado) {
        return res
          .status(400)
          .json({ message: "El estado especificado no existe" });
      }
    }

    if (nombre) instructor.nombre = nombre;
    if (correo) instructor.correo = correo;
    if (celular) instructor.celular = celular;
    if (EstadoId) instructor.EstadoId = EstadoId;
    instructor.UsuarioId = UsuarioId;

    await instructor.save();

    res.status(200).json(instructor);
  } catch (error) {
    console.error("Error al actualizar el instructor", error);
    res.status(500).json({ message: error.message });
  }
};

export const uploadInstructoresExcel = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No se recibió ningún archivo" });
    }

    const UsuarioId = req.usuario.id;
    const workbook = XLSX.readFile(req.file.path);
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rawRows = XLSX.utils.sheet_to_json(sheet, { defval: "" });

    const rows = rawRows.map((row) => {
      const normalized = {};
      Object.keys(row).forEach((key) => {
        const cleanKey = String(key).trim().toUpperCase();
        normalized[cleanKey] = row[key];
      });
      return normalized;
    });

    let procesadas = 0;
    let conError = 0;
    const errores = [];

    for (const [index, row] of rows.entries()) {
      const nombreRaw = row.NOMBRE;
      const correoRaw = row.CORREO;
      const celularRaw = row.CELULAR;
      const estadoNombreRaw = row.ESTADO || "ACTIVO";

      const nombre =
        nombreRaw !== undefined && nombreRaw !== null
          ? String(nombreRaw).trim()
          : "";
      const correo =
        correoRaw !== undefined && correoRaw !== null
          ? String(correoRaw).trim().toLowerCase()
          : "";
      const celular =
        celularRaw !== undefined && celularRaw !== null
          ? String(celularRaw).trim()
          : "";
      const estadoNombre =
        estadoNombreRaw !== undefined && estadoNombreRaw !== null
          ? String(estadoNombreRaw).trim().toUpperCase()
          : "ACTIVO";

      if (!nombre || !correo || !celular) {
        conError++;
        errores.push(
          `Fila ${index + 2}: faltan campos obligatorios (nombre, correo o celular)`
        );
        continue;
      }

      try {
        const consultaCorreo = await Instructores.findOne({
          where: { correo },
        });
        if (consultaCorreo) {
          conError++;
          errores.push(
            `Fila ${index + 2}: el instructor con correo ${correo} ya existe`
          );
          continue;
        }

        const consultaCelular = await Instructores.findOne({
          where: { celular },
        });
        if (consultaCelular) {
          conError++;
          errores.push(
            `Fila ${index + 2}: el celular ${celular} ya está usado por otro usuario`
          );
          continue;
        }

        const estado = await Estado.findOne({
          where: { estadoName: estadoNombre },
        });
        if (!estado) {
          conError++;
          errores.push(
            `Fila ${index + 2}: el estado ${estadoNombre} no existe (use ACTIVO o INACTIVO)`
          );
          continue;
        }

        await Instructores.create({
          nombre,
          correo,
          celular,
          EstadoId: estado.id,
          UsuarioId,
        });

        procesadas++;
      } catch (innerError) {
        console.error(
          `Error procesando fila ${index + 2}:`,
          innerError.message
        );
        conError++;
        errores.push(
          `Fila ${index + 2}: ${innerError.message || "Error inesperado"}`
        );
      }
    }

    return res.status(200).json({
      message: "Archivo procesado",
      procesadas,
      conError,
      errores,
    });
  } catch (error) {
    console.error("Error al procesar archivo de instructores", error);
    res.status(500).json({
      message: "Ocurrió un error al procesar el archivo de instructores",
    });
  }
};
