import React from "react";
import { useAuth } from "../context/AuthContext";
import Sidebar from "../components/Sidebar";
import HomeHeader from "../components/Home";

const HomePage = () => {
  const { user } = useAuth();

  const hasPermission = (perm) =>
    user?.DetallePermisos?.some(
      (p) => p.Permiso.nombrePermiso === perm
    );

  const cards = [
    {
      title: "Dashboard",
      description: "Resumen general del inventario y actividad reciente.",
      href: "/dashboard",
      show: true,
    },
    {
      title: "Usuarios",
      description: "Gestión de usuarios del sistema y sus roles.",
      href: "/usuarios",
      show: hasPermission("Vista Usuario"),
    },
    {
      title: "Fichas",
      description: "Administrar fichas, programas, jornadas e instructores.",
      href: "/fichas",
      show: hasPermission("Vista Fichas"),
    },
    {
      title: "Instructores",
      description: "Registrar y actualizar instructores.",
      href: "/instructores",
      show: hasPermission("Vista Instructores"),
    },
    {
      title: "Inventario consumo controlado",
      description: "Consultar y gestionar el inventario de consumo controlado.",
      href: "/ConsumoControladoGeneral",
      show: hasPermission("Vista Subcategorias"),
    },
    {
      title: "Inventario consumo devolutivo",
      description: "Consultar y gestionar el inventario devolutivo.",
      href: "/ConsumoDevolutivoGeneral",
      show: hasPermission("Vista Subcategorias"),
    },
    {
      title: "Préstamos",
      description: "Gestionar préstamos de herramientas a fichas.",
      href: "/prestamos",
      show: hasPermission("vista Prestamos"),
    },
    {
      title: "Pedidos",
      description: "Gestionar pedidos de insumos para formación.",
      href: "/pedidos",
      show: hasPermission("vista Pedidos"),
    },
    {
      title: "Historial",
      description: "Consultar historial de movimientos.",
      href: "/historial",
      show: true,
    },
  ].filter((c) => c.show);

  const [sidebarToggle, setSidebarToggle] = React.useState(false);

  return (
    <div className="flex min-h-screen">
      <Sidebar sidebarToggle={sidebarToggle} />
      <div
        className={`flex flex-col flex-grow px-6 pb-6 bg-gray-100 ${
          sidebarToggle ? "ml-64" : ""
        } mt-16`}
      >
        <HomeHeader
          sidebarToggle={sidebarToggle}
          setSidebarToggle={setSidebarToggle}
        />
        <div className="mt-4">
          <h1 className="text-2xl font-bold mb-4">Inicio</h1>
          <p className="text-sm text-gray-600 mb-6">
            Selecciona una opción para ir rápidamente al módulo
            correspondiente.
          </p>
          <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map((card) => (
              <a
                key={card.href}
                href={card.href}
                className="block bg-white rounded-lg shadow hover:shadow-lg transition-shadow border border-gray-200 p-4"
              >
                <h2 className="text-lg font-semibold mb-1">{card.title}</h2>
                <p className="text-sm text-gray-600">{card.description}</p>
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default HomePage;

