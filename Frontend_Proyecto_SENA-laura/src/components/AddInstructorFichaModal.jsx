import React, { useEffect, useState } from "react";
import { api } from "../api/token";
import { FaTimes } from "react-icons/fa";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

const AddInstructorFichaModal = ({ isOpen, onClose }) => {
  const [instructores, setInstructores] = useState([]);
  const [fichas, setFichas] = useState([]);
  const [formData, setFormData] = useState({
    InstructorId: "",
    FichaId: "",
    semestre: "",
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchOptions = async () => {
      try {
        const token = localStorage.getItem("token");
        const [instRes, fichasRes] = await Promise.all([
          api.get("/Instructor", {
            headers: { Authorization: `Bearer ${token}` },
          }),
          api.get("/Fichas", {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);

        setInstructores(instRes.data || []);
        setFichas(fichasRes.data || []);
      } catch (error) {
        toast.error("Error cargando instructores o fichas", {
          position: "top-right",
        });
      }
    };

    if (isOpen) {
      fetchOptions();
    }
  }, [isOpen]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async () => {
    const { InstructorId, FichaId, semestre } = formData;
    if (!InstructorId || !FichaId || !semestre) {
      toast.error("Todos los campos son obligatorios", {
        position: "top-right",
      });
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const response = await api.post(
        "/fichas-instructores",
        {
          InstructorId: Number(InstructorId),
          FichaId: Number(FichaId),
          semestre,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (response.status === 201) {
        toast.success("Relación creada correctamente", {
          position: "top-right",
          autoClose: 2000,
        });
        setTimeout(() => {
          onClose(true);
          setFormData({ InstructorId: "", FichaId: "", semestre: "" });
        }, 2000);
      } else {
        toast.error("Error al crear la relación", {
          position: "top-right",
        });
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Error al crear la relación",
        {
          position: "top-right",
        }
      );
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-fondo bg-opacity-50">
      <div className="bg-white rounded-lg shadow-lg sm:w-full md:w-1/3 mt-4 max-h-screen overflow-y-auto">
        <div className="flex justify-end p-2">
          <button onClick={() => onClose(false)}>
            <FaTimes className="text-black w-4 h-4" />
          </button>
        </div>
        <div className="px-6 pb-6">
          <h2 className="text-center font-bold text-2xl mb-4">
            Asignar Ficha a Instructor
          </h2>

          <div className="flex flex-col mb-3">
            <label className="mb-1 font-bold text-sm">Instructor *</label>
            <select
              name="InstructorId"
              value={formData.InstructorId}
              onChange={handleChange}
              className="bg-grisClaro text-sm rounded-lg px-2 h-8"
            >
              <option value="">Seleccione un instructor</option>
              {instructores.map((inst) => (
                <option key={inst.id} value={inst.id}>
                  {inst.nombre} - {inst.correo}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col mb-3">
            <label className="mb-1 font-bold text-sm">Ficha *</label>
            <select
              name="FichaId"
              value={formData.FichaId}
              onChange={handleChange}
              className="bg-grisClaro text-sm rounded-lg px-2 h-8"
            >
              <option value="">Seleccione una ficha</option>
              {fichas.map((ficha) => (
                <option key={ficha.id} value={ficha.id}>
                  {ficha.NumeroFicha} - {ficha.Programa} ({ficha.Jornada})
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col mb-4">
            <label className="mb-1 font-bold text-sm">Semestre / Trimestre *</label>
            <input
              type="text"
              name="semestre"
              value={formData.semestre}
              onChange={handleChange}
              className="bg-grisClaro text-sm rounded-lg px-2 h-8"
            />
          </div>

          <div className="flex justify-center">
            <button
              className="btn-danger2 mx-2"
              onClick={() => onClose(false)}
              disabled={loading}
            >
              Cancelar
            </button>
            <button
              className="btn-primary2 mx-2"
              onClick={handleSubmit}
              disabled={loading}
            >
              {loading ? "Guardando..." : "Guardar"}
            </button>
          </div>
        </div>
      </div>
      <ToastContainer />
    </div>
  );
};

export default AddInstructorFichaModal;

