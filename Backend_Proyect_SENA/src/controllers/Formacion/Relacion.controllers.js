import Instructores from "../../models/Instructores.js";
import Fichas from "../../models/Fichas.js";
import InstructorFicha from "../../models/FI_IN.js";
import Usuario from "../../models/Usuario.js";
import XLSX from "xlsx";

export const obtenerRelaciones = async (req, res) => {
  try {
    const relaciones = await InstructorFicha.findAll({
      include: [
        {
          model: Instructores,
          attributes: ["nombre", "correo", "celular"],
        },
        {
          model: Fichas,
          attributes: ["NumeroFicha", "Programa", "Jornada"],
        },
        {
          model: Usuario,
          attributes: ["nombre"], // Datos del usuario que realizó la acción
        },
      ],
    });

    res.status(200).json(relaciones);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Error al obtener las relaciones entre instructores y fichas",
    });
  }
};

export const asignarInstructorAFichas = async (req, res) => {
  try {
    const {
      nombreInstructor,
      correoInstructor,
      celularInstructor,
      fichas,
      semestre,
    } = req.body;

    const UsuarioId = req.usuario.id;
    let instructor = await Instructores.findOne({
      where: { correo: correoInstructor },
    });
    if (!instructor) {
      instructor = await Instructores.create({
        nombre: nombreInstructor,
        correo: correoInstructor,
        celular: celularInstructor,
        EstadoId: 1,
        UsuarioId,
      });
    }

    for (const fichaData of fichas) {
      const { numeroFicha, programaFicha, jornadaFicha } = fichaData;

      const numeroFichaStr =
        numeroFicha !== undefined && numeroFicha !== null
          ? String(numeroFicha).trim()
          : "";

      let ficha = await Fichas.findOne({
        where: { NumeroFicha: numeroFichaStr },
      });
      if (!ficha) {
        ficha = await Fichas.create({
          NumeroFicha: numeroFichaStr,
          Programa: programaFicha,
          Jornada: jornadaFicha,
          EstadoId: 1,
          UsuarioId,
        });
      }

      await InstructorFicha.findOrCreate({
        where: {
          InstructorId: instructor.id,
          FichaId: ficha.id,
          semestre,
          UsuarioId,
        },
      });
    }

    res
      .status(200)
      .json({ message: "Instructor y fichas relacionados correctamente" });
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .json({ message: "Ocurrió un error al relacionar instructor y fichas" });
  }
};

export const crearRelacionManual = async (req, res) => {
  try {
    const { InstructorId, FichaId, semestre } = req.body;
    const UsuarioId = req.usuario.id;

    if (!InstructorId || !FichaId || !semestre) {
      return res.status(400).json({
        message: "InstructorId, FichaId y semestre son obligatorios",
      });
    }

    const instructor = await Instructores.findByPk(InstructorId);
    if (!instructor) {
      return res.status(404).json({ message: "Instructor no encontrado" });
    }

    const ficha = await Fichas.findByPk(FichaId);
    if (!ficha) {
      return res.status(404).json({ message: "Ficha no encontrada" });
    }

    const [relacion] = await InstructorFicha.findOrCreate({
      where: {
        InstructorId,
        FichaId,
        semestre,
        UsuarioId,
      },
    });

    return res.status(201).json(relacion);
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .json({ message: "Ocurrió un error al crear la relación manual" });
  }
};

export const uploadFichasInstructores = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No se recibió ningún archivo" });
    }

    const UsuarioId = req.usuario.id;
    const workbook = XLSX.readFile(req.file.path);
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rawRows = XLSX.utils.sheet_to_json(sheet, { defval: "" });

    // Normalizar encabezados: quitar espacios y pasar a mayúsculas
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
      const correoInstructorRaw =
        row.CORREO_INSTRUCTOR || row.CORREO || row.INSTRUCTOR || "";
      const correoInstructor =
        correoInstructorRaw !== undefined && correoInstructorRaw !== null
          ? String(correoInstructorRaw).trim().toLowerCase()
          : "";

      const numeroFichaRaw = row.NUMERO_FICHA || row.FICHA;
      const programaFichaRaw = row.PROGRAMA_FICHA || row.PROGRAMA || "";
      const jornadaRaw = row.JORNADA;
      const semestreRaw = row.SEMESTRE || row.TRIMESTRE;

      const numeroFicha =
        numeroFichaRaw !== undefined && numeroFichaRaw !== null
          ? String(numeroFichaRaw).trim()
          : "";
      const programaFicha =
        programaFichaRaw !== undefined && programaFichaRaw !== null
          ? String(programaFichaRaw).trim().toUpperCase()
          : "";
      // Normalizar jornada a MAÑANA / TARDE / NOCHE
      let jornadaFicha =
        jornadaRaw !== undefined && jornadaRaw !== null
          ? String(jornadaRaw).trim().toUpperCase()
          : "MAÑANA";
      if (!["MAÑANA", "TARDE", "NOCHE"].includes(jornadaFicha)) {
        jornadaFicha = "MAÑANA";
      }
      const semestre =
        semestreRaw !== undefined && semestreRaw !== null
          ? String(semestreRaw).trim()
          : "";

      if (
        !correoInstructor ||
        !numeroFicha ||
        !programaFicha ||
        !semestre
      ) {
        conError++;
        errores.push(
          `Fila ${index + 2}: faltan campos obligatorios (instructor, ficha o semestre)`
        );
        continue;
      }

      try {
        let instructor = await Instructores.findOne({
          where: { correo: correoInstructor },
        });
        if (!instructor) {
          conError++;
          errores.push(
            `Fila ${index + 2}: instructor con correo ${correoInstructor} no existe`
          );
          continue;
        }

        let ficha = await Fichas.findOne({
          where: { NumeroFicha: numeroFicha },
        });
        if (!ficha) {
          ficha = await Fichas.create({
            NumeroFicha: numeroFicha,
            Programa: programaFicha,
            Jornada: jornadaFicha,
            EstadoId: 1,
            UsuarioId,
          });
        }

        await InstructorFicha.findOrCreate({
          where: {
            InstructorId: instructor.id,
            FichaId: ficha.id,
            semestre,
            UsuarioId,
          },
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
    console.error(error);
    res.status(500).json({
      message: "Ocurrió un error al procesar el archivo de fichas e instructores",
    });
  }
};
