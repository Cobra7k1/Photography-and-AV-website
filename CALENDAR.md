# Administración del calendario

Abre `/es/calendario` y pulsa **Administración**. La clave de desarrollo está en
`.env.development.local`, en la variable `CALENDAR_ADMIN_KEY`. El archivo está excluido de Git.
El código anterior ya no sirve. El panel requiere una sesión de una hora.
Usa **Sign out** al terminar.

## Antes del despliegue

En Netlify, configura `CALENDAR_ADMIN_KEY` en las variables privadas del entorno de producción
con acceso para las funciones. Usa una clave aleatoria independiente de al menos 32 caracteres,
por ejemplo una generada por tu gestor de contraseñas. Guárdala en el gestor.
No uses el prefijo `PUBLIC_`. Si falta la variable, el panel y la escritura quedan bloqueados.
El calendario público sigue disponible. Para invalidar las sesiones existentes cambia la clave
y vuelve a desplegar.

El dominio para las etiquetas canónicas y el mapa del sitio procede de `SITE_URL` o de `URL`
en Netlify. Si usas un dominio propio, verifica que corresponda al dominio público principal.
