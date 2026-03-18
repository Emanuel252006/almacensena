import React, { useEffect, useState, useRef } from "react";
import { api } from "../api/token";
import { FaTimes } from "react-icons/fa";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

const AddInstructorModal = ({ isOpen, onClose, instructor }) => {
  const [usuario, setUsuario] = useState([]);
  const [estados, setEstados] = useState([]);
  const [formErrors, setFormErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState("manual");
  const [file, setFile] = useState(null);
  const fileInputRef = useRef(null);
  const [formData, setFormData] = useState({
    nombre: "",
    correo: "",
    celular: "",
    EstadoId: "",
  });

  useEffect(() => {
    if (isOpen) {
      setLoading(true);
    }
  }, [isOpen]);

  useEffect(() => {
    if (instructor) {
      setFormData({
        nombre: instructor.nombre || "",
        correo: instructor.correo || "",
        celular: instructor.celular || "",
        EstadoId: instructor.EstadoId || "",
      });
    }
  }, [instructor]);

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

    fetchStates();
  }, []);

  const validateInput = (name, value) => {
    let errorMessage = "";
    if (name === "nombre") {
      const nameRegex = /^[A-Za-z\s-_\u00C0-\u017F]+$/;
      if (!nameRegex.test(value) || /\d/.test(value)) {
        errorMessage = "El nombre no puede contener caracteres especiales.";
      }
    } else if (name === "correo") {
      const correoRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
      if (!correoRegex.test(value)) {
        errorMessage = "El correo debe ser un correo válido.";
      }
    }
    return errorMessage;
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    const processedValue =
      name === "EstadoId" || name === "celular" ? Number(value) : value;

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
      nombre: "",
      correo: "",
      celular: "",
      EstadoId: "",
    });
  };

  const handleCreateInstructor = async () => {
    const { nombre, correo, celular, EstadoId } = formData;
    const nombreError = validateInput("nombre", nombre);
    const correoError = validateInput("correo", correo);

    if (nombreError || correoError) {
      setFormErrors({
        nombre: nombreError,
        correo: correoError,
      });
      showToastError("Por favor, corrige los errores antes de agregar.");
      return;
    }

    if (!nombre || !correo || !celular || !EstadoId) {
      showToastError("Todos los campos son obligatorios.");
      return;
    }

    setLoading(true);
    try {
      const token = document.cookie.replace(
        /(?:(?:^|.;\s)token\s*\=\s*([^;]).$)|^.*$/,
        "$1"
      );
      const response = await api.post("/Instructor", formData, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.status === 201) {
        toast.success("Instructor agregado exitosamente", {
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
          "Ocurrió un error!, por favor intenta con un correo diferente."
        );
      }
    } catch (error) {
      showToastError(
        "Ocurrió un error!, por favor intenta con un correo diferente."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e) => {
    setFile(e.target.files[0] || null);
  };

  const handleUploadExcelInstructores = async () => {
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
        "/upload-instructores",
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
            `Archivo procesado. Instructores creados: ${procesadas}. Con error: ${conError}.`,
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
            errores && errores.length ? ` Detalle: ${errores[0]}` : "";
          showToastError(
            `No se creó ningún instructor. Filas con error: ${conError}.${detalle}`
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
        showToastError(
          "Hubo un problema al procesar el archivo de instructores"
        );
      }
    } catch (error) {
      console.error("Error al subir el archivo de instructores:", error);
      showToastError("Error al subir el archivo de instructores");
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
                  Registro Intructor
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
                        Nombres y Apellidos *
                      </label>
                      <input
                        className="bg-grisClaro text-sm rounded-lg px-2 h-8"
                        type="text"
                        name="nombre"
                        value={formData.nombre}
                        onChange={handleInputChange}
                        onKeyPress={(e) => {
                          if (/\d/.test(e.key)) {
                            e.preventDefault();
                          }
                        }}
                      />
                      {formErrors.nombre && (
                        <div className="text-red-400 text-sm mt-1 px-2">
                          {formErrors.nombre}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col">
                      <label className="mb-1 font-bold text-sm">
                        Correo *
                      </label>
                      <input
                        className="bg-grisClaro text-sm rounded-lg px-2 h-8"
                        type="text"
                        name="correo"
                        value={formData.correo}
                        onChange={handleInputChange}
                      />
                      {formErrors.correo && (
                        <div className="text-red-400 text-sm mt-1">
                          {formErrors.correo}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col">
                      <label className="mb-1 font-bold text-sm">
                        Telefono *
                      </label>
                      <input
                        className="bg-grisClaro text-sm rounded-lg px-2 h-8"
                        type="text"
                        name="celular"
                        value={formData.celular}
                        onChange={handleInputChange}
                        onKeyPress={(e) => {
                          if (!/[0-9]/.test(e.key)) {
                            e.preventDefault();
                          }
                        }}
                        maxLength={10}
                      />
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
                  </>
                ) : (
                  <div className="flex flex-col mt-2 space-y-2">
                    <p className="text-sm text-gray-600">
                      Selecciona un archivo de Excel con columnas: NOMBRE,
                      CORREO, CELULAR y opcionalmente ESTADO (ACTIVO /
                      INACTIVO).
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
                      onClick={handleCreateInstructor}
                    >
                      Agregar
                    </button>
                  ) : (
                    <button
                      className="btn-primary2 mx-2"
                      onClick={handleUploadExcelInstructores}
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

export default AddInstructorModal;
