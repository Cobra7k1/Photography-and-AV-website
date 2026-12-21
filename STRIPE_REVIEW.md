# Reflections · Revisión de Stripe

El planificador oficial de Stripe aceptó el flujo web de Checkout alojado para compras únicas de fotos digitales en USD en el entorno Dante sandbox. Se revisó la integración existente. El alcance excluye suscripciones, facturación periódica y cobros de servicios de música y video.

## Lo que ya está implementado

- El servidor comprueba el acceso al evento y recalcula el importe a partir del catálogo antes de crear una sesión de pago. El carrito admite una o varias fotos con paquetes opcionales.
- Checkout recibe el precio calculado y el navegador abre la URL de Stripe. Esta modalidad no necesita una clave publicable en el navegador. Se puede conservar el precio dinámico por pedido.
- El webhook comprueba la firma del cuerpo original. La entrega valida sesión, pedido, estado pagado, modalidad, moneda e importe. Las descargas se limitan a los archivos de la compra y caducan en siete días.
- La conexión OAuth del planificador y las credenciales del servidor de la tienda se administran por separado.

## Prioridades antes de activar ventas

1. **Cambiar la clave de prueba expuesta.** Sustituirla en el panel del entorno correcto, revocar la anterior y revisar registros de uso. Guardar la nueva clave únicamente en variables privadas. Preferir una clave restringida con los permisos necesarios para crear y recuperar sesiones. No copiar credenciales al chat ni a Git.
2. **Separar los identificadores del acceso privado.** En `src/lib/shop/orders.js`, el mismo identificador aparece en los metadatos de Checkout y PaymentIntent y en el enlace de descarga. Generar una credencial de entrega independiente al confirmar el pago. En `src/pages/api/shop/[action].js`, autorizar solo esa credencial. Vincular el retorno del navegador al comprador con una cookie firmada y conservar el enlace del correo para otro dispositivo.
3. **Hacer seguros los reintentos.** En `src/scripts/shop.js` conservar un identificador estable por intento de compra. En el servidor persistir la operación y sus parámetros antes de crear Checkout, usar la misma clave de idempotencia al reintentar y registrar la sesión con escritura condicional. Evitar crear otra sesión tras una respuesta perdida. Una nueva selección requiere una operación nueva.
4. **Conciliar eventos y reembolsos.** Después de verificar la firma, recuperar la sesión actual de Stripe, comprobarla contra el pedido y procesar la entrega una sola vez aunque el webhook y el retorno se crucen. El sistema ya evita algunas duplicaciones de pedidos y correos. Añadir pruebas de concurrencia, pagos pendientes, reembolsos y revocación de acceso. Actualmente un reembolso no revoca el enlace.
5. **Métodos de pago.** El código limita Checkout a tarjeta. Para ampliar las opciones, administrar los métodos desde Stripe y quitar la restricción cuando la tienda pueda mostrar el estado pendiente y procesar fallos asíncronos. Conservar USD y verificar que cualquier cambio de moneda sea compatible con la validación del pedido.

## Prueba de aceptación

Seguir [TIENDA.md](TIENDA.md). En un sitio HTTPS de pruebas aislado configurar las variables privadas STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, RESEND_API_KEY y STORE_FROM_EMAIL, además del origen del sitio y la clave de administración. Usar el destino /api/shop/webhook para checkout.session.completed y checkout.session.async_payment_succeeded. El secreto de firma debe corresponder a ese destino y al mismo entorno de la clave.

Probar una compra con varias fotos, cancelar otra y repetir el envío del evento de pago. Verificar que se genera un solo pedido y un solo correo. Comprobar el enlace en otro dispositivo, el bloqueo de fotos no compradas y la caducidad. Los tests locales de tests/shop*.mjs usan datos simulados y no confirman el acceso al servicio real.

## Referencias oficiales

- [Checkout alojado](https://docs.stripe.com/payments/accept-a-payment?payment-ui=checkout&ui=stripe-hosted)
- [Entrega tras la compra](https://docs.stripe.com/checkout/fulfillment)
- [Idempotencia](https://docs.stripe.com/api/idempotent_requests)
- [Protección de claves](https://docs.stripe.com/keys-best-practices)
- [Metadatos de Stripe](https://docs.stripe.com/metadata)
