# Restaurar base de datos Banco_Herramienta

## Opción A: Tienes el archivo `.dump` (pg_dump custom)

```bash
# Crear la base de datos
psql -U postgres -c 'CREATE DATABASE "Banco_Herramienta" WITH ENCODING '\''UTF8'\'';'

# Restaurar desde el dump
pg_restore -U postgres -d Banco_Herramienta -v ruta/al/archivo.dump
```

## Opción B: Solo tienes el esquema (script SQL)

```bash
# 1. Crear la base
psql -U postgres -c 'CREATE DATABASE "Banco_Herramienta" WITH ENCODING '\''UTF8'\'';'

# 2. Ejecutar el script de esquema
psql -U postgres -d Banco_Herramienta -f schema_Banco_Herramienta.sql
```

Desde `psql`:

```sql
CREATE DATABASE "Banco_Herramienta" WITH ENCODING 'UTF8';
\c Banco_Herramienta
\i C:/ruta/completa/Backend_Proyect_SENA/schema_Banco_Herramienta.sql
```

## Variables de entorno del backend

En tu `.env` del backend define la base recién creada:

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=Banco_Herramienta
DB_USER=tu_usuario
DB_PASSWORD=tu_password
ENV=development
```

Si usas `ENV=SENA`, el backend activa SSL para la conexión a PostgreSQL.

## Después de restaurar

1. Copia `.env.example` a `.env` (o usa el `.env` ya creado) y ajusta `DB_PASSWORD`, `PASSWORD_ADMIN`, `SECRET_KEY` si quieres.
2. Arranca el backend: `npm run dev` (puerto 9100). Los modelos Sequelize harán `sync({ alter: true })` y crearán el usuario administrador por defecto si la tabla `Usuarios` está vacía.
3. Arranca el frontend: desde `Frontend_Proyecto_SENA-laura` ejecuta `npm install` y `npm run dev` (Vite suele usar puerto 5173).
4. Los datos del dump original (productos, fichas, etc.) **no** están en `schema_Banco_Herramienta.sql`; solo tablas y datos de Estados/Roles. Si necesitas esos datos, restaura con `pg_restore` desde el `.dump` original.
