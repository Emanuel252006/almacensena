import { Op, ValidationError } from "sequelize";
import Producto from "../../models/Producto.js";
import Pedido from "../../models/Pedido.js";
import PedidoProducto from "../../models/PedidoProducto.js";
import nodemailer from "nodemailer";
import Estado from "../../models/Estado.js";

export const actualizarSalidaProducto = async (req, res) => {
  const { id } = req.params; 
  const { productos } = req.body; 

  console.log("Datos recibidos para actualizar salida:", req.body);

  try {
    const pedido = await Pedido.findByPk(id, {
      include: [{ model: Producto, through: { attributes: ['cantidadSalida', 'cantidadSolicitar'] } }],
    });

    if (!pedido) {
      return res.status(404).json({ message: `Pedido con id ${id} no encontrado.`});
    }
    for (const producto of productos) {
      if (typeof producto.cantidadSalida !== 'number' || isNaN(producto.cantidadSalida) || producto.cantidadSalida < 0) {
          return res.status(400).json({ message: `La cantidad de salida para el producto ${producto.ProductoId} no es válida.` });
      }
  }

    for (const producto of productos) {
      const pedidoProducto = await PedidoProducto.findOne({
        where: {
          PedidoId: pedido.id,
          ProductoId: producto.ProductoId,
        },
      });

      if (!pedidoProducto) {
        return res.status(404).json({ message: `El producto con id ${producto.ProductoId} no está asociado a este pedido.` });
      }

      const cantidadSolicitar = pedidoProducto.cantidadSolicitar - pedidoProducto.cantidadSalida;
      if (producto.cantidadSalida > cantidadSolicitar) {
        return res.status(400).json({ message: `La cantidad solicitada para el producto ${producto.ProductoId} excede la cantidad disponible.` });
      }

      pedidoProducto.cantidadSalida += producto.cantidadSalida;
      await pedidoProducto.save();

      const productoData = await Producto.findByPk(producto.ProductoId);
      if (!productoData) {
        return res.status(404).json({ message: `Producto con id ${producto.ProductoId} no encontrado.` });
      }

     
      if (productoData.cantidadActual < producto.cantidadSalida) {
        return res.status(400).json({ message: `No hay suficiente cantidad en inventario para el producto ${producto.ProductoId}.` });
      }

      productoData.cantidadActual -= producto.cantidadSalida; 
      productoData.cantidadSalida = (productoData.cantidadSalida || 0) + producto.cantidadSalida; 
      
      if (productoData.cantidadActual <= 2) {
        const estadoAgotado = await Estado.findOne({ where: { estadoName: "AGOTADO" } });
        if (estadoAgotado) {
          productoData.EstadoId = estadoAgotado.id; 
        }
      }

      await productoData.save();
    }

    // Actualizar estado del pedido a ENTREGADO
    const estadoEntregado = await Estado.findOne({ where: { estadoName: "ENTREGADO" } });
    if (estadoEntregado) {
      pedido.EstadoId = estadoEntregado.id;
      await pedido.save();
    }

    let correoEnviado = false;
    let motivoNoEnviado = "";
    if (pedido.correo) {
      try {
        const pedidoActualizado = await Pedido.findByPk(pedido.id, {
          include: [{ model: Producto, through: { attributes: ['cantidadSalida', 'cantidadSolicitar'] } }],
        });
        await enviarCorreoNotificacion(pedidoActualizado);
        correoEnviado = true;
        console.log("[CORREO] Enviado correctamente a:", pedido.correo);
      } catch (error) {
        motivoNoEnviado = error.message || String(error);
        console.error("[CORREO] NO ENVIADO. Motivo:", motivoNoEnviado);
        if (error.response) console.error("[CORREO] Detalle SMTP:", error.response);
      }
    } else {
      motivoNoEnviado = "El pedido no tiene correo registrado.";
      console.warn("[CORREO] NO ENVIADO.", motivoNoEnviado);
    }

    return res.status(200).json({
      message: "Salida de productos actualizada con éxito",
      pedido,
      correoEnviado,
      motivoNoEnviado: correoEnviado ? undefined : motivoNoEnviado,
    });

  } catch (error) {
    console.error("Error al actualizar la salida de productos:", error);
    return res.status(500).json({ message: "Error al actualizar la salida de productos." });
  }
};

const enviarCorreoNotificacion = async (pedido) => {
  const user = process.env.MAIL_USER || "inventariodelmobiliario@gmail.com";
  const pass = process.env.MAIL_PASS || "";
  if (!pass) {
    throw new Error("MAIL_PASS no configurado en .env. Para Gmail usa una contraseña de aplicación.");
  }
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass },
  });

  const fecha = pedido.createdAt ? new Date(pedido.createdAt).toLocaleDateString("es-CO", { dateStyle: "long" }) : "—";
  const listaProductos = (pedido.Productos || []).map((p) => {
    const pp = p.PedidoProducto || {};
    return `  • ${p.nombre || "Producto"} (cód. ${p.codigo || "—"}): solicitado ${pp.cantidadSolicitar ?? "—"}, entregado ${pp.cantidadSalida ?? "—"}`;
  }).join("\n");

  const texto = [
    "SENA - Centro Tecnológico del Mobiliario",
    "Gestión de Infraestructura y Logística",
    "",
    "Su solicitud de salida de bienes ha sido procesada y está lista para recoger.",
    "",
    "--- DATOS DEL PEDIDO ---",
    `Número de pedido: ${pedido.id}`,
    `Fecha de solicitud: ${fecha}`,
    `Código de ficha: ${pedido.codigoFicha || "—"}`,
    `Área: ${pedido.area || "—"}`,
    `Jefe de oficina / coordinador: ${pedido.jefeOficina || "—"}`,
    `Servidor asignado: ${pedido.servidorAsignado || "—"}`,
    "",
    "--- PRODUCTOS ENTREGADOS ---",
    listaProductos || "  (sin detalle)",
    "",
    "Puede pasar a recoger los productos en el área de almacén. Ante dudas, contacte al administrador del sistema.",
    "",
    "Este es un correo automático, no responder.",
  ].join("\n");

  const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><style>
  body { font-family: Arial, sans-serif; line-height: 1.5; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
  h1 { color: #0d47a1; font-size: 1.25rem; border-bottom: 2px solid #0d47a1; padding-bottom: 8px; }
  h2 { color: #1565c0; font-size: 1rem; margin-top: 20px; }
  .datos { background: #f5f5f5; padding: 12px 16px; border-radius: 8px; margin: 12px 0; }
  .datos p { margin: 6px 0; }
  table { width: 100%; border-collapse: collapse; margin: 12px 0; }
  th, td { border: 1px solid #ddd; padding: 8px 12px; text-align: left; }
  th { background: #e3f2fd; }
  .aviso { background: #e8f5e9; padding: 12px; border-radius: 8px; margin-top: 20px; }
  .pie { font-size: 0.85rem; color: #666; margin-top: 24px; }
</style></head>
<body>
  <h1>SENA - Centro Tecnológico del Mobiliario</h1>
  <p><strong>Gestión de Infraestructura y Logística</strong></p>
  <p>Su solicitud de salida de bienes ha sido <strong>procesada</strong> y está <strong>lista para recoger</strong>.</p>

  <h2>Datos del pedido</h2>
  <div class="datos">
    <p><strong>Número de pedido:</strong> ${pedido.id}</p>
    <p><strong>Fecha de solicitud:</strong> ${fecha}</p>
    <p><strong>Código de ficha:</strong> ${pedido.codigoFicha || "—"}</p>
    <p><strong>Área:</strong> ${pedido.area || "—"}</p>
    <p><strong>Jefe de oficina / coordinador:</strong> ${pedido.jefeOficina || "—"}</p>
    <p><strong>Servidor asignado:</strong> ${pedido.servidorAsignado || "—"}</p>
  </div>

  <h2>Productos entregados</h2>
  <table>
    <thead><tr><th>Producto</th><th>Código</th><th>Cant. solicitada</th><th>Cant. entregada</th></tr></thead>
    <tbody>
      ${(pedido.Productos || []).map((p) => {
        const pp = p.PedidoProducto || {};
        return `<tr><td>${p.nombre || "—"}</td><td>${p.codigo || "—"}</td><td>${pp.cantidadSolicitar ?? "—"}</td><td>${pp.cantidadSalida ?? "—"}</td></tr>`;
      }).join("") || "<tr><td colspan=\"4\">Sin detalle</td></tr>"}
    </tbody>
  </table>

  <div class="aviso">Puede pasar a recoger los productos en el área de almacén. Ante dudas, contacte al administrador del sistema.</div>
  <p class="pie">Este es un correo automático, no responder.</p>
</body>
</html>`;

  const mailOptions = {
    from: user,
    to: pedido.correo,
    subject: `[SENA] Pedido #${pedido.id} listo para recoger - Salida de bienes`,
    text: texto,
    html: html,
  };

  await transporter.sendMail(mailOptions);
};