# NEXO MAPS 2.0 — versión de prueba

**No reemplaza index.html ni central.html.** La versión local usa la clave
`nexo_maps_v2_test` de localStorage: empieza sin registros y no toca los del
NEXO original. El panel en línea utiliza la autenticación y los permisos
actuales de Supabase; las operaciones de clientes, cobros y rutas son reales,
por lo que se recomienda probar con una cuenta y rutas de ensayo.

- Local: `nexo-maps-v2.html`
- En línea: `nexo-central-v2.html`
- Código compartido: `nexo-maps-v2.js` y `nexo-maps-v2.css`
- Integración de operaciones y GPS: `nexo-operaciones-v2.js`, `nexo-central-v2.js`
- Migración adicional: `nexo-maps-v2.sql`
- Pruebas lógicas automatizadas: `nexo-maps-v2.test.js`

## Buscador
Se priorizan las sugerencias de clientes/lugares guardados, coordenadas,
direcciones públicas Geoapify (cuando hay clave) y Photon de respaldo.
Área El Salvador por defecto; puede elegirse búsqueda mundial.
En el panel central hay campos de departamento, municipio/distrito; la búsqueda
local toma el contexto de los campos de ruta. Los resultados sin precisión
de edificio requieren confirmar o ajustar el marcador. Una URL de mapa con
coordenadas también puede pegarse; enlaces abreviados sin coordenadas no se resuelven.
Las sugerencias públicas mientras se escribe son una opción explícita y
solo funcionan con Geoapify. Photon se reserva para búsquedas manuales.
Los clientes registrados permiten reutilizar ubicaciones frecuentes sin enviarlas
al geocodificador. Los resultados no garantizan cobertura de todos los negocios.

Para activar Geoapify, crear una clave de proyecto en
https://myprojects.geoapify.com/ y configurar **solamente la clave pública
restringida al dominio** en `nexo-geo-config.js`. No publicar claves privadas,
contraseñas, service_role ni claves administrativas. El mismo archivo de
configuración se comparte con la versión original; si se desea aislar la
configuración, copiarlo y cambiar la referencia solo en las dos páginas de prueba.
La cuota gratuita puede agotarse; el buscador no depende de ella para elegir
un marcador manualmente. Los mapas siguen sujetos a conectividad, disponibilidad
y condiciones de uso de sus fuentes; usar proveedores con cuota/garantía
contratada para flotas de uso intenso.

## Track GPS y Supabase

1. Confirmar que `nexo-central.sql` y `nexo-operaciones.sql` ya están instalados
   y guardar una copia de seguridad del esquema. No es preciso volver a ejecutarlos.
2. Abrir el proyecto `wfrnehpcilcgedsraztf` y su editor SQL.
3. Ejecutar una sola vez `nexo-maps-v2.sql`. Es aditivo y transaccional.
4. Con una cuenta cobrador, abrir una ruta propia abierta, pulsar
   **Registrar Track de esta ruta** y consentir. Activar **Compartir ubicación**.
5. En una cuenta admin responsable/developer, abrir esa ruta y pulsar **Track**.
   Deben aparecer las muestras GPS guardadas (si hay dos o más muestras
   consecutivas se dibuja una línea). Calles, Satélite y Relieve pueden cambiarse
   sin borrar el Track. La línea punteada es el orden previsto, no el recorrido real.
6. Detener el GPS o el registro de Track. Los registros previos permanecen
   consultables mediante permisos. La ruta no puede registrar nuevas
   muestras después de pasar a regresada o cerrada.

El servidor solo acepta muestras de un cobrador activo en su propia ruta abierta,
si coincide con una posición GPS reciente y la precisión es <=100 metros.
Máximo una muestra cada 15 segundos por cobrador. No es un mecanismo antifraude:
los GPS de un teléfono pueden falsearse. Solo se muestra el historial de
30 días y hasta las 2,500 muestras más recientes por ruta. El historial no está
disponible para cuentas anónimas ni otros administradores. Los puntos se
separan por sesión o pausas de más de dos minutos, sin dibujar trayectos no medidos.
La distancia aproximada suma los segmentos de GPS medidos, sin unir pausas; no es una medición exacta ni una distancia por calles. Los navegadores
pueden suspender la página o el GPS en segundo plano: no promete seguimiento
cuando la aplicación está cerrada. 

La migración hace limpieza de registros mayores de 30 días al guardar nuevas
muestras. Configurar también una tarea diaria en Supabase Cron/Jobs con rol de
base de datos (el comando está al final del SQL); de otro modo, si no hay uso,
los registros antiguos pueden seguir físicamente en la tabla aunque la API
ya no los muestre. Definir política de privacidad y consentimiento de la empresa
antes del uso real.

## Verificación
Ejecutar `node --test nexo-maps-v2.test.js` (Node 18+).
La prueba simula respuesta Geoapify 429, respuesta Photon, filtros, URL de mapa,
cancelación, cambio de capas y Track separado. No prueba la red real ni la
base de datos real. La integración con Supabase exige la migración y una
validación autenticada con cuentas de ensayo. 
