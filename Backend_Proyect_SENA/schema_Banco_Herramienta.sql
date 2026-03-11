-- =============================================================================
-- Esquema Banco_Herramienta (reconstruido desde dump PostgreSQL)
-- Ejecutar como superusuario en PostgreSQL.
-- 1) Crear la base: CREATE DATABASE "Banco_Herramienta" WITH ENCODING 'UTF8';
-- 2) Conectar a ella y ejecutar este archivo: \c Banco_Herramienta
-- 3) Luego: \i ruta/al/schema_Banco_Herramienta.sql
-- =============================================================================

SET client_encoding = 'UTF8';
SET standard_conforming_strings = 'on';

-- -----------------------------------------------------------------------------
-- Tipos ENUM
-- -----------------------------------------------------------------------------
CREATE TYPE public."enum_Fichas_Jornada" AS ENUM (
  'MAÑANA',
  'TARDE',
  'NOCHE'
);

CREATE TYPE public."enum_Herramientas_condicion" AS ENUM (
  'BUENO',
  'REGULAR',
  'MALO',
  'Bueno',
  'Regular',
  'Malo'
);

-- -----------------------------------------------------------------------------
-- Tablas (orden por dependencias)
-- -----------------------------------------------------------------------------
CREATE TABLE public."Estados" (
  id SERIAL PRIMARY KEY,
  "estadoName" VARCHAR(255) NOT NULL UNIQUE,
  "createdAt" TIMESTAMPTZ NOT NULL,
  "updatedAt" TIMESTAMPTZ NOT NULL
);

CREATE TABLE public."Roles" (
  id SERIAL PRIMARY KEY,
  "rolName" VARCHAR(255) NOT NULL UNIQUE
);

CREATE TABLE public."Permisos" (
  id SERIAL PRIMARY KEY,
  "nombrePermiso" VARCHAR(255) NOT NULL UNIQUE
);

CREATE TABLE public."Usuarios" (
  id SERIAL PRIMARY KEY,
  "Documento" VARCHAR(255) NOT NULL UNIQUE,
  nombre VARCHAR(255) NOT NULL UNIQUE,
  correo VARCHAR(255) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL UNIQUE,
  "createdAt" TIMESTAMPTZ NOT NULL,
  "updatedAt" TIMESTAMPTZ NOT NULL,
  "EstadoId" INTEGER REFERENCES public."Estados"(id) ON UPDATE CASCADE ON DELETE SET NULL,
  "RolId" INTEGER REFERENCES public."Roles"(id) ON UPDATE CASCADE ON DELETE SET NULL
);

CREATE TABLE public."DetallePermisos" (
  id SERIAL PRIMARY KEY,
  "UsuarioId" INTEGER REFERENCES public."Usuarios"(id) ON UPDATE CASCADE ON DELETE SET NULL,
  "PermisoId" INTEGER REFERENCES public."Permisos"(id) ON UPDATE CASCADE ON DELETE SET NULL
);

CREATE TABLE public."Categorias" (
  id SERIAL PRIMARY KEY,
  "categoriaName" VARCHAR(255) NOT NULL UNIQUE,
  "createdAt" TIMESTAMPTZ NOT NULL,
  "updatedAt" TIMESTAMPTZ NOT NULL,
  "EstadoId" INTEGER REFERENCES public."Estados"(id) ON UPDATE CASCADE ON DELETE SET NULL
);

CREATE TABLE public."Subcategorias" (
  id SERIAL PRIMARY KEY,
  "subcategoriaName" VARCHAR(255) NOT NULL,
  "createdAt" TIMESTAMPTZ NOT NULL,
  "updatedAt" TIMESTAMPTZ NOT NULL,
  "CategoriaId" INTEGER REFERENCES public."Categorias"(id) ON UPDATE CASCADE ON DELETE SET NULL,
  "EstadoId" INTEGER REFERENCES public."Estados"(id) ON UPDATE CASCADE ON DELETE SET NULL
);

CREATE TABLE public."UnidadesMedidas" (
  id SERIAL PRIMARY KEY,
  tipo VARCHAR(255) NOT NULL,
  sigla VARCHAR(255) NOT NULL,
  nombre VARCHAR(255) NOT NULL,
  equivalencia VARCHAR(255) NOT NULL
);
-- Sin createdAt/updatedAt según dump original

CREATE TABLE public."Fichas" (
  id SERIAL PRIMARY KEY,
  "NumeroFicha" VARCHAR(255) NOT NULL UNIQUE,
  "Programa" VARCHAR(255) NOT NULL,
  "Jornada" public."enum_Fichas_Jornada" NOT NULL DEFAULT 'MAÑANA',
  "createdAt" TIMESTAMPTZ NOT NULL,
  "updatedAt" TIMESTAMPTZ NOT NULL,
  "EstadoId" INTEGER REFERENCES public."Estados"(id) ON UPDATE CASCADE ON DELETE SET NULL,
  "UsuarioId" INTEGER REFERENCES public."Usuarios"(id) ON UPDATE CASCADE ON DELETE SET NULL
);

CREATE TABLE public."Instructores" (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(255) NOT NULL UNIQUE,
  correo VARCHAR(255) NOT NULL UNIQUE,
  celular BIGINT NOT NULL UNIQUE,
  "createdAt" TIMESTAMPTZ NOT NULL,
  "updatedAt" TIMESTAMPTZ NOT NULL,
  "EstadoId" INTEGER REFERENCES public."Estados"(id) ON UPDATE CASCADE ON DELETE SET NULL,
  "UsuarioId" INTEGER REFERENCES public."Usuarios"(id) ON UPDATE CASCADE ON DELETE SET NULL
);

CREATE TABLE public."InstructorFicha" (
  id SERIAL PRIMARY KEY,
  semestre VARCHAR(255) NOT NULL,
  "createdAt" TIMESTAMPTZ NOT NULL,
  "updatedAt" TIMESTAMPTZ NOT NULL,
  "InstructorId" INTEGER REFERENCES public."Instructores"(id) ON UPDATE CASCADE ON DELETE SET NULL,
  "FichaId" INTEGER REFERENCES public."Fichas"(id) ON UPDATE CASCADE ON DELETE SET NULL,
  "UsuarioId" INTEGER REFERENCES public."Usuarios"(id) ON UPDATE CASCADE ON DELETE SET NULL,
  UNIQUE ("InstructorId", "FichaId", semestre, "UsuarioId")
);

CREATE TABLE public."Productos" (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(255) NOT NULL UNIQUE,
  codigo VARCHAR(255) NOT NULL UNIQUE,
  descripcion VARCHAR(255) NOT NULL,
  "cantidadEntrada" INTEGER NOT NULL,
  "cantidadSalida" INTEGER NOT NULL,
  "cantidadActual" INTEGER NOT NULL,
  "VolumenTotal" VARCHAR(255),
  marca VARCHAR(255) NOT NULL,
  "createdAt" TIMESTAMPTZ NOT NULL,
  "updatedAt" TIMESTAMPTZ NOT NULL,
  "UsuarioId" INTEGER REFERENCES public."Usuarios"(id) ON UPDATE CASCADE ON DELETE SET NULL,
  "EstadoId" INTEGER REFERENCES public."Estados"(id) ON UPDATE CASCADE ON DELETE SET NULL,
  "SubcategoriaId" INTEGER REFERENCES public."Subcategorias"(id) ON UPDATE CASCADE ON DELETE SET NULL,
  "UnidadMedidaId" INTEGER REFERENCES public."UnidadesMedidas"(id) ON UPDATE CASCADE ON DELETE SET NULL
);

CREATE TABLE public."Pedidos" (
  id SERIAL PRIMARY KEY,
  "codigoFicha" VARCHAR(255) NOT NULL,
  area VARCHAR(255) NOT NULL,
  "jefeOficina" VARCHAR(255) NOT NULL,
  "cedulaJefeOficina" VARCHAR(255) NOT NULL,
  "servidorAsignado" VARCHAR(255) NOT NULL,
  "cedulaServidor" VARCHAR(255) NOT NULL,
  firma VARCHAR(255),
  correo VARCHAR(255) NOT NULL,
  "createdAt" TIMESTAMPTZ NOT NULL,
  "updatedAt" TIMESTAMPTZ NOT NULL,
  "EstadoId" INTEGER REFERENCES public."Estados"(id) ON UPDATE CASCADE ON DELETE SET NULL
);

CREATE TABLE public."PedidosProductos" (
  id SERIAL PRIMARY KEY,
  "cantidadSolicitar" INTEGER NOT NULL,
  "cantidadSalida" INTEGER NOT NULL,
  observaciones VARCHAR(255),
  "createdAt" TIMESTAMPTZ NOT NULL,
  "updatedAt" TIMESTAMPTZ NOT NULL,
  "ProductoId" INTEGER NOT NULL REFERENCES public."Productos"(id) ON UPDATE CASCADE ON DELETE CASCADE,
  "PedidoId" INTEGER NOT NULL REFERENCES public."Pedidos"(id) ON UPDATE CASCADE ON DELETE CASCADE,
  UNIQUE ("ProductoId", "PedidoId")
);

CREATE TABLE public."Herramientas" (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(255) NOT NULL,
  codigo VARCHAR(255) NOT NULL UNIQUE,
  "createdAt" TIMESTAMPTZ NOT NULL,
  "updatedAt" TIMESTAMPTZ NOT NULL,
  "SubcategoriaId" INTEGER REFERENCES public."Subcategorias"(id) ON UPDATE CASCADE ON DELETE SET NULL,
  "EstadoId" INTEGER REFERENCES public."Estados"(id) ON UPDATE CASCADE ON DELETE SET NULL,
  "UsuarioId" INTEGER REFERENCES public."Usuarios"(id) ON UPDATE CASCADE ON DELETE SET NULL,
  marca VARCHAR(255) NOT NULL,
  condicion public."enum_Herramientas_condicion" NOT NULL DEFAULT 'Bueno',
  observaciones VARCHAR(255),
  "fechaDeIngreso" DATE NOT NULL
);

CREATE TABLE public."Prestamos" (
  id SERIAL PRIMARY KEY,
  "codigoFicha" VARCHAR(255) NOT NULL,
  area VARCHAR(255) NOT NULL,
  correo VARCHAR(255) NOT NULL,
  "jefeOficina" VARCHAR(255) NOT NULL,
  "cedulaJefeOficina" VARCHAR(255) NOT NULL,
  "servidorAsignado" VARCHAR(255) NOT NULL,
  "cedulaServidor" VARCHAR(255) NOT NULL,
  "fechaDevolucion" TIMESTAMPTZ NOT NULL,
  observaciones VARCHAR(255),
  "EstadoId" INTEGER NOT NULL REFERENCES public."Estados"(id) ON UPDATE CASCADE,
  firma VARCHAR(255),
  "createdAt" TIMESTAMPTZ NOT NULL,
  "updatedAt" TIMESTAMPTZ NOT NULL
);

CREATE TABLE public."PrestamosHerramientas" (
  "cantidadSolicitar" INTEGER NOT NULL DEFAULT 1,
  "fechaDevolucion" TIMESTAMPTZ NOT NULL,
  observaciones VARCHAR(255),
  "createdAt" TIMESTAMPTZ NOT NULL,
  "updatedAt" TIMESTAMPTZ NOT NULL,
  "PrestamoId" INTEGER NOT NULL REFERENCES public."Prestamos"(id) ON UPDATE CASCADE ON DELETE CASCADE,
  "HerramientumId" INTEGER NOT NULL REFERENCES public."Herramientas"(id) ON UPDATE CASCADE ON DELETE CASCADE,
  PRIMARY KEY ("PrestamoId", "HerramientumId")
);

-- -----------------------------------------------------------------------------
-- Índices útiles (opcionales, el backend puede recrearlos)
-- -----------------------------------------------------------------------------
CREATE UNIQUE INDEX categorias_categoria_name ON public."Categorias" ("categoriaName");
CREATE UNIQUE INDEX estados_estado_name ON public."Estados" ("estadoName");
CREATE INDEX fichas__numero_ficha__programa__jornada ON public."Fichas" ("NumeroFicha", "Programa", "Jornada");
CREATE UNIQUE INDEX instructor_ficha__instructor_id__ficha_id_semestre__usuario_id ON public."InstructorFicha" ("InstructorId", "FichaId", semestre, "UsuarioId");
CREATE INDEX instructores_nombre_correo_celular ON public."Instructores" (nombre, correo, celular);
CREATE UNIQUE INDEX permisos_nombre_permiso ON public."Permisos" ("nombrePermiso");
CREATE UNIQUE INDEX roles_rol_name ON public."Roles" ("rolName");
CREATE INDEX subcategorias_subcategoria_name__categoria_id__estado_id ON public."Subcategorias" ("subcategoriaName", "CategoriaId", "EstadoId");
CREATE UNIQUE INDEX usuarios__documento_nombre_correo_password__estado_id__rol_id ON public."Usuarios" ("Documento", nombre, correo, password, "EstadoId", "RolId");

-- -----------------------------------------------------------------------------
-- Datos iniciales mínimos (Estados, Roles) para que el backend arranque
-- -----------------------------------------------------------------------------
INSERT INTO public."Estados" ("estadoName", "createdAt", "updatedAt") VALUES
  ('ACTIVO', NOW(), NOW()),
  ('INACTIVO', NOW(), NOW()),
  ('AGOTADO', NOW(), NOW()),
  ('EN USO', NOW(), NOW()),
  ('PENDIENTE', NOW(), NOW()),
  ('EN PROCESO', NOW(), NOW()),
  ('ENTREGADO', NOW(), NOW());

INSERT INTO public."Roles" ("rolName") VALUES
  ('Administrador'),
  ('Instructor'),
  ('Aprendiz');
