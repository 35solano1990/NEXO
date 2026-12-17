# Base de datos limpia · proyecto futuro

Réplica estructural reconstruida a partir de `Base de datos 1.rar`. Contiene seis módulos y 40 tablas vacías, más tres vistas de consulta. No es una copia de los registros ni una aplicación terminada.

| Módulo | Tablas | Origen |
|---|---:|---|
| servicios | 12 | servicios.sql; variantes servicios3.sql, servicios4.sql y servis4.sql |
| northwind | 13 | northwind.sql |
| sucursales | 6 | corto2.sql |
| viajes | 7 | Agencia_Viajes_Proyecto.sql; se añadió Destino |
| conta | 1 | TablaEmpleado.sql |
| tareas | 1 | php-mysql-crud-master.zip, database/script.sql |

## Archivos

- `postgresql.sql`: esquema para PostgreSQL y Supabase; seis esquemas independientes `bd_*`. No instala datos ni elimina tablas. Ejecutar una sola vez en una base de pruebas nueva, mediante SQL Editor o `psql -v ON_ERROR_STOP=1 -f postgresql.sql`.
- `sqlite.sql`: versión local con prefijos por módulo; ejecutar en una base vacía. La precisión decimal, los límites de VARCHAR y los tipos temporales de SQLite no son equivalentes a PostgreSQL; usar PostgreSQL para importes de producción.
- `modelo.txt`: inventario de tablas, campos, claves y restricciones. Formato por línea: tabla~campos~PK~FK~defaults~checks; `!` significa NOT NULL y `+` identidad.
- `validar.py`: prueba automática con Python 3 y SQLite incorporado. Ejecutar `python validar.py`. Utiliza datos ficticios temporales en memoria y hace rollback.

## Decisiones de limpieza

Se eligió el esquema de servicios.sql (12 tablas), consolidando variantes redundantes sin transportar los INSERT originales. Se conservaron las claves de Northwind y se reemplazaron las consultas de ventas por producto y categoría por vistas con JOIN explícitos, agrupación por año y ventas brutas (sin descuento), conforme a los ejercicios. Se añadió una vista de saldo por cliente. No se portaron todas las vistas, procedimientos y ejercicios de SQL Server.

Se agregaron las relaciones de agencia-región y sucursal-cliente/gerente que faltaban, con relación circular diferible para gerente de sucursal. En viajes se incorporaron claves primarias, Destino, relaciones verificables, precisión monetaria y tipos coherentes de pasajeros e identificadores. El significado de Id_Description no se presume; se conserva como campo sin relación. El campo password de staff se sustituyó por password_hash opcional; para una aplicación real usar un proveedor de autenticación, no guardar contraseñas en texto plano. Se preservaron los nombres de columnas con comillas dobles; los tipos SQL Server se adaptaron a cada motor.

Se excluyeron los 21.113 INSERT del respaldo de servicios, los 3.308 INSERT de Northwind, documentos de laboratorio, capturas, archivos duplicados y el código PHP original con sus configuraciones. El módulo tareas conserva solo su esquema. No contiene registros personales, credenciales ni claves API.

## Validación y próximos pasos

SQLite: se comprobó instalación de 40 tablas vacías y 3 vistas, claves foráneas, identidad, restricciones y consultas de venta/saldo; se probaron datos ficticios y se revirtieron. PostgreSQL: conversión estructural preparada, aún pendiente de ejecución en un servidor PostgreSQL real. No se garantiza ausencia de errores en todos los motores o flujos futuros.

Para Supabase: los esquemas no son públicos y se revoca el acceso de PUBLIC. No agregarlos a los esquemas expuestos por la API ni conceder acceso a anon/authenticated sin configurar roles, RLS, políticas y auditoría. Crear un proyecto nuevo, independiente de NEXO. La autenticación y las pantallas de la futura aplicación quedan fuera de esta réplica.
