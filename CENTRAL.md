# NEXO: cuentas y GPS en línea

1. Ejecutar nexo-central.sql en Supabase SQL Editor. No reemplaza la mensajería existente.
2. Crear una cuenta Auth privada y confirmada para el desarrollador, y asignarle el rol developer con el INSERT comentado al final del SQL. No guardar contraseñas en GitHub.
3. Desde el panel central, el desarrollador asigna perfiles a cuentas Auth existentes y confirmadas. Puede asignar administradores y cobradores; cada administrador puede asignar sus propios cobradores.
4. Iniciar sesión en central.html en dos dispositivos. El cobrador activa GPS voluntariamente; el administrador consulta el mapa. Actualización del mapa cada 7 segundos; los envíos de GPS se limitan a uno cada 10 segundos como máximo y dependen de la disponibilidad de posición. Las posiciones se ocultan cuando tienen más de 2 minutos. No se promete GPS en segundo plano.
5. Comprobar que otro administrador no ve los cobradores ajenos y que una cuenta suspendida no publica GPS.

El módulo central no sincroniza aún las rutas ni los cobros locales. Los perfiles centrales se crean independientemente de las fichas locales. La mensajería anterior conserva su propia autenticación y permisos: suspender un perfil central no revoca automáticamente las conversaciones existentes. El servidor solo almacena la última posición por cobrador. No se ofrece historial de desplazamientos ni notificaciones push. Usar cuentas de prueba hasta verificar las políticas y el flujo completo.
