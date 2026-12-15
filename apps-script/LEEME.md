# Amigo secreto familiar

Aplicación web para el celular. La inscripción requiere código familiar. El panel usa una clave distinta. Solo entran al sorteo los aprobados. Para tres o más personas se crea un círculo de asignaciones: un regalo por persona, un destinatario único, nadie se saca a sí mismo y no hay parejas recíprocas. Guarda el resultado una sola vez. El botón de envío manda a cada correo el nombre y las tres ideas de la persona asignada.

## Publicar desde tu cuenta Google

1. En un computador, crea una nueva planilla privada en https://sheets.google.com y copia su ID (lo que aparece entre /d/ y /edit en la dirección). No compartas la planilla: contiene los correos y el sorteo.
2. Abre Extensiones → Apps Script en esa planilla. Pega el contenido de Code.gs en el archivo Código.gs que ya aparece. Pulsa + → HTML, nómbralo Index y pega el contenido de Index.html. Agrega otro archivo HTML llamado Admin con el contenido de Admin.html. Guarda los tres archivos.
3. En Apps Script, Configuración del proyecto → Propiedades de la secuencia de comandos, agrega:
   - SHEET_ID: el ID del paso 1.
   - INVITE_CODE: un código familiar de al menos 8 caracteres. Compártelo solo con tu familia.
   - ADMIN_PASSWORD: una clave larga y aleatoria, diferente al código familiar (al menos 16 caracteres). No la envíes por chat ni la pongas en el código.
4. Implementar → Nueva implementación → Aplicación web. Elige ejecutar como tú y acceso «Cualquier persona», si tu cuenta lo permite. Google te pedirá autorizar acceso a la planilla y envío de correos. Comparte solo la URL terminada en /exec y el código familiar, nunca la clave de administrador. Si una cuenta institucional impide el acceso general, usa una cuenta Gmail personal que permita esa opción.
5. Antes de compartir, usa otra planilla privada y una copia del proyecto para una prueba con tres direcciones que tú controles. Confirma la inscripción, el cierre y que cada correo llegue con un solo nombre. No uses cuentas ajenas para probar.
6. En el evento real, abre la URL terminada en /exec?admin=1 con la cuenta propietaria de la hoja privada de Mi unidad. El servidor comprueba la identidad del propietario y la clave en cada acción. Entra en «Administrar sorteo» y aprueba a quienes participarán. Revisa nombres y correos antes de pulsar «Cerrar y guardar el sorteo». Este paso no envía nada. Para repartir, pulsa «Enviar correos pendientes» y confirma. No compartas la planilla ni los resultados.

## Envíos y privacidad
- Enviado significa que Apps Script aceptó el envío; no acredita entrega en bandeja ni lectura. Revisa spam si alguien no recibe su resultado.
- Si se agota la cuota, los pendientes conservan su asignación. Puedes pulsar enviar otra vez cuando haya cuota. «Revisar envío» indica que no se pudo comprobar si salió; se omite en los reintentos para no duplicarlo. Antes de cambiar ese estado a «Pendiente» en la planilla privada, confirma que el mensaje no fue recibido.
- La interfaz del panel no muestra las asignaciones, pero el propietario de la planilla puede verlas. Mantén el archivo privado y archiva la implementación y borra datos que ya no necesites tras el intercambio.
- Personas con el mismo nombre deberían usar un apellido o apodo distintivo. Se requiere un correo distinto por persona.
- Preparado para un solo evento: para otro intercambio, usa una copia nueva con su propia planilla y códigos.

## Verificación local
node test.cjs ejecuta el backend con servicios Google simulados. Incluye 30 aprobados, un pendiente, duplicados, bloqueo del nuevo sorteo, cuota limitada y protección contra reenvíos. No envía correos reales ni sustituye una prueba de tu implementación.

Documentación: https://developers.google.com/apps-script/guides/web y https://developers.google.com/apps-script/guides/services/quotas.


## Invitación del 25 de diciembre y preferencias
- El presupuesto indicado es de $25.000 CLP. La ubicación sale como «por confirmar, probablemente en Padre Hurtado».
- Cada participante escribe tres ideas. El enlace opcional puede apuntar a una foto o al producto; la búsqueda de imágenes abre Google en otra pestaña y no comprueba precios ni stock. Las ideas y enlaces van en el correo privado de quien debe regalarle a esa persona. Su dirección de correo no se incluye.
- Para mostrar la foto familiar, sube una versión JPG, PNG o WebP de hasta 1,2 MB a tu Drive privado. Añade la propiedad de script FAMILY_PHOTO_ID con su identificador de archivo. La app la muestra únicamente al continuar a las ideas con el código de invitación válido; comparte ese código solo con tu familia. No abras el archivo de Drive al público. Verifica y autoriza el permiso adicional de lectura si Google lo solicita.
- Vista_previa_Amigo_Secreto.html muestra el diseño sin registrar participantes ni enviar correos.
