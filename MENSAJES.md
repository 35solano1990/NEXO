# NEXO: activar mensajería por internet

1. Crear un proyecto de Supabase (plan Free si es suficiente).
2. Ejecutar nexo-chat.sql en SQL Editor.
3. Desactivar el registro público en Authentication y crear usuarios de mensajería desde Authentication > Users. No copiar contraseñas a GitHub.
4. Crear una conversación por pareja autorizada (administrador y cobrador) con el INSERT comentado al final del SQL. Opcional: route_ref contiene el identificador local de la ruta para abrirla preseleccionada. Si no se informa, se elige la conversación desde el selector.
5. Editar nexo-chat-config.js con la URL HTTPS del proyecto y su clave publishable o anon, nunca service_role ni sb_secret.
6. Publicar con GitHub Pages. Desde NEXO, abrir Mensajes, iniciar sesión desde dos equipos con cuentas diferentes, enviar y verificar recepción (actualización cada cinco segundos con la ventana abierta).
7. Probar una tercera cuenta sin membresía: no debe ver ni enviar mensajes de otros.
8. Para revocar acceso a una conversación, poner active=false; la suspensión de usuarios locales no revoca automáticamente la autorización del servidor.

El chat tiene autenticación independiente. No sincroniza todavía los usuarios, rutas, cobros, GPS ni historial antiguo del almacenamiento local. No usar esos módulos con datos reales hasta migrarlos a una base con permisos en el servidor. Las credenciales del chat y el token se conservan solo durante la sesión abierta; el token expira y se vuelve a ingresar. No hay notificaciones push ni cifrado de extremo a extremo.
