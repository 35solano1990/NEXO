# Restablecimiento de contraseñas de NEXO

1. Crear en Authentication > Users una cuenta privada confirmada para el desarrollador.
2. En SQL Editor, asignar a esa cuenta el rol developer (sustituir el correo):

    insert into public.nexo_profiles(id,display_name,role)
    select id,'Desarrollador','developer' from auth.users
    where lower(email)=lower('TU_CORREO_PRIVADO') and email_confirmed_at is not null
    on conflict (id) do nothing;

3. En Edge Functions > Deploy a new function > Via Editor, crear la función con nombre nexo-reset-password y pegar el contenido de supabase/functions/nexo-reset-password/index.ts. Desplegar.
4. Mantener la verificación JWT de plataforma habilitada si funciona con el proyecto. La función también valida el token mediante Auth.getUser y exige perfil developer activo y confirmación de contraseña.
5. Entrar a central.html como desarrollador y probar el restablecimiento sobre una cuenta de prueba. Verificar que un administrador no puede ejecutar la función.
6. No guardar claves secretas ni contraseñas en GitHub. La función usa la credencial de servidor de Supabase disponible en su entorno. No entregar credenciales por correo público.
7. El cambio afecta la cuenta de Supabase, incluido el chat. No cambia las contraseñas locales de Rutas y cobros. Las sesiones ya iniciadas pueden conservar acceso hasta que expiren sus tokens; esta función no garantiza revocación inmediata de todos los dispositivos.
