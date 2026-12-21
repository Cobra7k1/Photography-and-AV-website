# Tienda de fotos de Reflections

## Preparar un evento

1. Abre `/admin-eventos`. Si la sesión está cerrada, se abrirá el acceso del calendario. Usa la clave de administración descrita en [CALENDAR.md](CALENDAR.md).
2. Pon nombre, lugar, fecha y, si quieres, último día de acceso. Las fechas de cierre siguen la zona horaria de Utah. Guarda el borrador. El acceso inicial es privado.
3. Sube los archivos finales en JPEG, PNG o WebP estático, hasta 30 MiB y 85 megapíxeles por archivo. Puedes seleccionar varios a la vez. Mantén la pestaña abierta. La sesión de administrador dura una hora. Conserva una copia de tus originales y revisa la ubicación GPS y otros metadatos antes de subirlos. La descarga entrega exactamente los bytes que subiste.
4. Elige la portada, revisa las vistas previas y retira las fotos que no quieras mostrar. Una foto retirada se conserva para las compras anteriores. La expiración de la galería tampoco borra archivos. El almacenamiento y la transferencia pueden generar cargos de Netlify.
5. El precio inicial de ejemplo es 10 USD por foto. El mínimo de venta es 0.50 USD. Activa paquetes solo si deseas descuentos. Con el precio inicial se venden 3 por $25, 5 por $35 y 10 por $55. Se forman grupos de 10, 5 y 3 en ese orden. El resto se cobra por unidad. Para entregas ya pagadas usa una galería privada de precio 0.
6. Marca **Publicar galería** y guarda. En la tienda pública se puede buscar por fecha, evento o lugar. Los eventos privados no aparecen en el catálogo. El código autoriza a ver todas las fotos de ese evento durante 24 horas, mientras esté activo. Puedes cambiarlo y bloquear los accesos anteriores. Para separar familias o clientes usa galerías distintas.
7. Descarga el QR del panel o comparte el enlace. El QR no incluye el código privado. Imprímelo solo desde el dominio definitivo. Prueba el enlace en otra ventana sin tu sesión de administrador.
8. Consulta las ventas brutas, números de fotos y referencia de sesión en **Pedidos y ventas**. Comprueba comisiones, impuestos y reembolsos en Stripe. El panel no descuenta reembolsos ni revoca automáticamente enlaces ya emitidos.

## Configuración privada de producción

En Netlify configura estas variables para las funciones, sin prefijo PUBLIC_. Separa las credenciales de prueba y producción. No las incluyas en Git, enlaces o mensajes.

| Variable | Valor |
| --- | --- |
| CALENDAR_ADMIN_KEY | Clave aleatoria de administración de al menos 32 caracteres |
| SITE_URL | Origen HTTPS de tu sitio, sin rutas. También se admite URL de Netlify |
| STRIPE_SECRET_KEY | Clave privada de Stripe del entorno correspondiente |
| STRIPE_WEBHOOK_SECRET | Secreto del destino de eventos de Stripe |
| RESEND_API_KEY | Clave de envío de Resend |
| STORE_FROM_EMAIL | Remitente de un dominio verificado en Resend |

Netlify Blobs usa el almacén privado `reflections-events` del sitio. Usa un sitio separado para las pruebas si no deseas compartir archivos y pedidos entre despliegues. En desarrollo local se usa un directorio temporal del equipo fuera del repositorio. Los datos locales no se transfieren al publicar y el sistema puede borrarlos. No uses la instancia de desarrollo para ventas reales.

## Prueba de aceptación antes de vender

1. Configura [Stripe Checkout](https://docs.stripe.com/checkout/fulfillment) en modo de prueba. Registra el destino HTTPS `/api/shop/webhook` para `checkout.session.completed` y `checkout.session.async_payment_succeeded`. Usa URL y claves del mismo entorno. Configura [Resend](https://resend.com/docs/dashboard/domains/introduction) con un remitente verificado.
2. Despliega en un sitio de prueba. Sin las credenciales la compra queda desactivada. Configurar las variables no comprueba que las claves sean válidas.
3. Crea un evento privado con fotos de prueba. Confirma que el QR pide código, que una ventana sin acceso no muestra imágenes y que las miniaturas llevan el monograma. Las capturas de pantalla siguen siendo posibles.
4. Prueba la cancelación y una compra de prueba con tu propio correo. Al confirmar el pago la web debe entregar únicamente la selección y el correo debe llegar con un enlace privado de siete días. Cualquiera con ese enlace puede descargar la compra. No lo publiques. Verifica la recepción del evento en Stripe y la entrega en Resend.
5. Revisa precios, permisos de publicación y condiciones de venta antes de activar las claves de producción. El sistema no añade impuestos automáticamente. Los enlaces de Stripe y los de descarga son privados.

Pruebas locales con Node 24: `node --test tests/shop*.mjs` y `npm run build`. La prueba automatizada de compra sustituye checkout, correo y almacenamiento por dobles locales. No mueve dinero ni envía correos.
