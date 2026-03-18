import React, { useEffect, useState, useRef } from "react";
import { api } from "../api/token";
import { FaTimes } from "react-icons/fa";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

const AddFichasModal = ({ isOpen, onClose, ficha }) => {
  const [estados, setEstados] = useState([]);
  const [instructores, setInstructores] = useState([]);
  const [formErrors, setFormErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState("manual"); // 'manual' | 'excel'
  const [file, setFile] = useState(null);
  const fileInputRef = useRef(null);
  const [formData, setFormData] = useState({
    NumeroFicha: "",
    Programa: "",
    Jornada: "",
    EstadoId: "",
    InstructorId: "",
    semestre: "",
  });

  useEffect(() => {
    if (isOpen) {
      setLoading(true);
    }
  }, [isOpen]);

  useEffect(() => {
    if (ficha) {
      setFormData({
        NumeroFicha: ficha.NumeroFicha || "",
        Programa: ficha.Programa || "",
        Jornada: ficha.Jornada || "",
        EstadoId: ficha.EstadoId || "",
      });
    }
  }, [ficha]);

  useEffect(() => {
    const fetchStates = async () => {
      try {
        const response = await api.get("/Estado");
        const filteredEstados = response.data.filter(
          (estado) => estado.id === 1 || estado.id === 2
        );
        setEstados(filteredEstados);
      } catch (error) {
        showToastError("Error al cargar los estados");
      }
    };

    const fetchInstructores = async () => {
      try {
        const token = document.cookie.replace(
          /(?:(?:^|.*;\s*)token\s*\=\s*([^;]*).*$)|^.*$/,
          "$1"
        );
        const response = await api.get("/Instructor", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        const activos = response.data.filter(
          (inst) =>
            inst.Estado && inst.Estado.estadoName === "ACTIVO"
        );
        setInstructores(activos);
      } catch (error) {
        showToastError("Error al cargar los instructores");
      }
    };

    fetchStates();
    fetchInstructores();
  }, []);

  const showToastError = (message) => {
    toast.error(message, {
      position: "top-right",
      autoClose: 2000,
      hideProgressBar: false,
      closeOnClick: true,
      pauseOnHover: true,
      draggable: true,
      progress: undefined,
    });
  };

  const resetForm = () => {
    setFormData({
      NumeroFicha: "",
      Programa: "",
      Jornada: "",
      EstadoId: "",
      InstructorId: "",
      semestre: "",
    });
  };

  const validateInput = (name, value) => {
    let errorMessage = "";
    if (name === "NumeroFicha") {
      const numberRegex = /^[0-9]+$/;
      if (!numberRegex.test(value)) {
        errorMessage = "El Numero Ficha solo puede contener números.";
      }
    } else if (name === "Jornada") {
      const jornadaRegex = /^[A-Za-z\s-_\u00C0-\u017F]+$/;
      if (!jornadaRegex.test(value) || /\d/.test(value)) {
        errorMessage = "La Jornada  no puede contener caracteres especiales.";
      }
    } else if (name === "Programa") {
      const programaRegex = /^[A-Za-z\s-_\u00C0-\u017F]+$/;
      if (!programaRegex.test(value) || /\d/.test(value)) {
        errorMessage = "El Programa no puede contener caracteres especiales.";
      }
    }
    return errorMessage;
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    const processedValue =
      name === "UsuarioId" || name === "EstadoId"
        ? Number(value)
        : value.toUpperCase();

    const errorMessage = validateInput(name, processedValue);
    setFormErrors((prevErrors) => ({
      ...prevErrors,
      [name]: errorMessage,
    }));

    setFormData((prevData) => ({
      ...prevData,
      [name]: processedValue,
    }));
  };

  const handleCreate = async () => {
    const { NumeroFicha, Jornada, Programa, EstadoId, InstructorId, semestre } =
      formData;

    const NumeroFichaError = validateInput("NumeroFicha", NumeroFicha);
    const JornadaError = validateInput("Jornada", Jornada);
    const ProgramaError = validateInput("Programa", Programa);

    if (NumeroFichaError || JornadaError || ProgramaError) {
      setFormErrors({
        NumeroFicha: NumeroFichaError,
        Jornada: JornadaError,
        Programa: ProgramaError,
      });

      if (NumeroFichaError) {
        showToastError("El número de ficha es inválido o está vacío.");
      }
      if (JornadaError) {
        showToastError("Por favor, selecciona una jornada válida.");
      }
      if (ProgramaError) {
        showToastError(
          "El campo de programa es obligatorio y debe ser válido."
        );
      }

      return;
    }

    if (!NumeroFicha || !Programa || !Jornada || !EstadoId || !InstructorId || !semestre) {
      if (!NumeroFicha) {
        showToastError("El campo 'Número de Ficha' es obligatorio.");
      }
      if (!Programa) {
        showToastError("El campo 'Programa' es obligatorio.");
      }
      if (!Jornada) {
        showToastError("El campo 'Jornada' es obligatorio.");
      }
      if (!EstadoId) {
        showToastError("El campo 'Estado' es obligatorio.");
      }
      if (!InstructorId) {
        showToastError("El campo 'Instructor líder' es obligatorio.");
      }
      if (!semestre) {
        showToastError("El campo 'Semestre' es obligatorio.");
      }
      return;
    }

    setLoading(true);
    try {
      const token = document.cookie.replace(
        /(?:(?:^|.*;\s*)token\s*\=\s*([^;]*).*$)|^.*$/,
        "$1"
      );

      const response = await api.post("/Fichas", formData, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.status === 200) {
        const fichaCreada = response.data;

        try {
          await api.post(
            "/fichas-instructores",
            {
              InstructorId,
              FichaId: fichaCreada.id,
              semestre,
            },
            {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            }
          );
        } catch (relError) {
          showToastError(
            "La ficha se creó, pero hubo un error al asignar el instructor líder."
          );
        }
        toast.success("Ficha agregada exitosamente", {
          position: "top-right",
          autoClose: 2000,
          hideProgressBar: false,
          closeOnClick: true,
          pauseOnHover: true,
          draggable: true,
          progress: undefined,
        });
        resetForm();
        setTimeout(() => {
          onClose(response.data);
        }, 2000);
      } else {
        showToastError(
          "Error al agregar la ficha. Verifica los datos e intenta nuevamente."
        );
      }
    } catch (error) {
      showToastError(
        "Ocurrió un error inesperado. Intenta con un Programa o Jornada diferente."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e) => {
    setFile(e.target.files[0] || null);
  };

  const handleUploadExcelFichas = async () => {
    if (!file) {
      showToastError("Por favor selecciona un archivo de Excel");
      return;
    }

    const formDataExcel = new FormData();
    formDataExcel.append("file", file);

    try {
      const token = document.cookie.replace(
        /(?:(?:^|.*;\s*)token\s*\=\s*([^;]*).*$)|^.*$/,
        "$1"
      );

      const response = await api.post(
        "/upload-fichas-instructores",
        formDataExcel,
        {
          headers: {
            "Content-Type": "multipart/form-data",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.status === 200) {
        const { procesadas = 0, conError = 0, errores = [] } =
          response.data || {};

        if (procesadas > 0) {
          toast.success(
            `Archivo procesado. Fichas creadas/relacionadas: ${procesadas}. Con error: ${conError}.`,
            {
              position: "top-right",
              autoClose: 3000,
              hideProgressBar: false,
              closeOnClick: true,
              pauseOnHover: true,
              draggable: true,
              progress: undefined,
            }
          );
        } else if (conError > 0) {
          const detalle =
            errores && errores.length
              ? ` Detalle: ${errores[0]}`
              : "";
          showToastError(
            `No se creó ninguna ficha. Filas con error: ${conError}.${detalle}`
          );
        } else {
          showToastError(
            "El archivo se procesó pero no se encontraron filas válidas."
          );
        }

        setFile(null);
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }

        if (procesadas > 0) {
          setTimeout(() => {
            onClose(response.data || true);
          }, 2000);
        }
      } else {
        showToastError("Hubo un problema al procesar el archivo de fichas");
      }
    } catch (error) {
      console.error("Error al subir el archivo de fichas:", error);
      showToastError("Error al subir el archivo de fichas");
    }
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-fondo bg-opacity-50 ${
        isOpen ? "" : "hidden"
      }`}
    >
      <div className="bg-white rounded-lg shadow-lg sm:w-full md:w-1/4 mt-4 max-h-screen overflow-y-auto">
        <div className="flex justify-end p-2">
          <button onClick={onClose}>
            <FaTimes className="text-black w-4 h-4" />
          </button>
        </div>
        <div className="flex items-center justify-center space-y-4 md:space-y-0 mb-4">
          <div className="w-full md:w-3/4">
            <div className="font-inter ml-2">
              <div className="space-y-2 md:space-y-2 text-left">
                <h6 className="font-bold text-center text-2xl mb-2">
                  Registro Fichas
                </h6>

                <div className="flex flex-col mb-2">
                  <label className="mb-1 font-bold text-sm">
                    Modo de registro
                  </label>
                  <select
                    className="bg-grisClaro text-sm rounded-lg px-2 h-8"
                    value={mode}
                    onChange={(e) => setMode(e.target.value)}
                  >
                    <option value="manual">Manual</option>
                    <option value="excel">Carga masiva (Excel)</option>
                  </select>
                </div>

                {mode === "manual" ? (
                  <>
                    <div className="flex flex-col">
                      <label className="mb-1 font-bold text-sm">
                        Numero de Ficha *
                      </label>
                      <input
                        className="bg-grisClaro text-sm rounded-lg px-2 h-8"
                        type="text"
                        name="NumeroFicha"
                        value={formData.NumeroFicha}
                        onChange={handleInputChange}
                        maxLength={7}
                      />
                      {formErrors.NumeroFicha && (
                        <div className="text-red-400 text-sm mt-1 px-2">
                          {formErrors.NumeroFicha}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col">
                      <label className="mb-1 font-bold text-sm">
                        Programa *
                      </label>
                      <input
                        className="bg-grisClaro text-sm rounded-lg px-2 h-8"
                        type="text"
                        name="Programa"
                        value={formData.Programa}
                        onChange={handleInputChange}
                      />
                      {formErrors.Programa && (
                        <div className="text-red-400 text-sm mt-1">
                          {formErrors.Programa}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col">
                      <label className="mb-1 font-bold text-sm">
                        Jornada *
                      </label>
                      <select
                        className="bg-grisClaro text-sm rounded-lg px-2 h-8"
                        name="Jornada"
                        value={formData.Jornada}
                        onChange={handleInputChange}
                      >
                        <option value="">Seleccione una Jornada</option>
                        <option value="MAÑANA">MAÑANA</option>
                        <option value="TARDE">TARDE</option>
                        <option value="NOCHE">NOCHE</option>
                      </select>
                    </div>

                    <div className="flex flex-col">
                      <label className="mb-1 font-bold text-sm">
                        Estado *
                      </label>
                      <select
                        className="bg-grisClaro text-sm rounded-lg px-2 h-8"
                        name="EstadoId"
                        value={formData.EstadoId}
                        onChange={handleInputChange}
                      >
                        <option value="">Seleccione un estado</option>
                        {estados.map((estado) => (
                          <option
                            key={estado.id}
                            value={estado.id}
                            style={{
                              color:
                                estado.estadoName === "ACTIVO"
                                  ? "green"
                                  : estado.estadoName === "INACTIVO"
                                  ? "red"
                                  : "inherit",
                            }}
                          >
                            {estado.estadoName}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-col">
                      <label className="mb-1 font-bold text-sm">
                        Instructor líder *
                      </label>
                      <select
                        className="bg-grisClaro text-sm rounded-lg px-2 h-8"
                        name="InstructorId"
                        value={formData.InstructorId}
                        onChange={handleInputChange}
                      >
                        <option value="">Seleccione un instructor</option>
                        {instructores.map((inst) => (
                          <option key={inst.id} value={inst.id}>
                            {inst.nombre} - {inst.correo}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-col">
                      <label className="mb-1 font-bold text-sm">
                        Semestre *
                      </label>
                      <input
                        className="bg-grisClaro text-sm rounded-lg px-2 h-8"
                        type="text"
                        name="semestre"
                        value={formData.semestre}
                        onChange={handleInputChange}
                      />
                    </div>
                  </>
                ) : (
                  <div className="flex flex-col mt-2 space-y-2">
                    <p className="text-sm text-gray-600">
                      Selecciona un archivo de Excel con la estructura de
                      fichas e instructores que espera el sistema.
                    </p>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".xlsx,.xls"
                      onChange={handleFileChange}
                      className="text-sm"
                    />
                  </div>
                )}
              </div>
              <div className="sm:w-full md:w-full flex flex-col justify-end">
                <div className="flex justify-center mt-4 mb-4 mx-2">
                  <button className="btn-danger2 mx-2" onClick={onClose}>
                    Cancelar
                  </button>
                  {mode === "manual" ? (
                    <button
                      className="btn-primary2 mx-2"
                      onClick={handleCreate}
                    >
                      Agregar
                    </button>
                  ) : (
                    <button
                      className="btn-primary2 mx-2"
                      onClick={handleUploadExcelFichas}
                    >
                      Importar desde Excel
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <ToastContainer />
    </div>
  );
};

export default AddFichasModal;
