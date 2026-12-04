# Presentar el prototipo

[English](demo-guide.md) · Español

Con Node.js 22.18 o superior, ejecuta `npm ci` la primera vez y después `npm run dev`. Abre la dirección local de Vite y usa únicamente información ficticia. La interfaz está en español y no requiere conexión con un backend.

## Recorrido de dos minutos

1. **Explorar.** El directorio muestra diez creadores ficticios repartidos entre fursuits y accesorios, cosplay y vestuario, e ilustración y arte digital. Prueba la búsqueda, las categorías, el presupuesto aproximado y **Solo con cupo**. El corazón guarda perfiles para compararlos en **Mis encargos**.
2. **Perfil.** Abre **Taller Bruma**. Revisa portafolio, descripción, servicios, cupos, plazo, condiciones, revisiones y precio orientativo. Los importes son ejemplos, no tarifas reales.
3. **Nueva solicitud.** Pulsa **Solicitar cotización**. Completa categoría, producto, nombre, descripción, al menos una referencia visual local, presupuesto, moneda, fecha, país, idioma y la declaración de mayoría de edad. Intenta enviar sin la declaración para ver la validación. Al enviar se crea un folio persistente.
4. **Panel del creador.** En el selector **Modo demo** cambia a **Creador**. El prototipo representa al creador de la solicitud más reciente; también puedes cambiar de perfil en **Mi estudio**. Abre la solicitud y pulsa **Preparar cotización**. Define alcance, precio, moneda, plazo, condiciones, revisiones y vigencia.
5. **Aceptación.** Vuelve a **Comprador** en el selector de rol. En **Mis encargos** abre el expediente, revisa la cotización y pulsa **Aceptar cotización**. La aceptación crea una sola orden con los términos congelados.
6. **Pago simulado.** En el expediente pulsa **Simular pago**, marca la confirmación y observa el cambio a **En proceso**. No se solicita tarjeta ni se procesa dinero real.
7. **Expediente.** La pantalla central reúne folio, comprador y creador ficticios, referencias, solicitud original, cotización aceptada, precio total, estado de contratación, estado de pago, historial y avances ilustrativos. La tarjeta de comisión muestra el modelo propuesto del 5%: 10,000 MXN → 500 MXN de comisión → 9,500 MXN para el creador antes de otros cargos e impuestos.
8. **Cierre.** Como creador, marca el encargo como completado desde **Mi estudio → Encargos** o desde el expediente. Como comprador, comprueba que el estado y el historial persisten al recargar.
9. **Administración.** Cambia a **Administrador**. Consulta métricas calculadas solo con los registros ficticios, solicitudes, creadores y encargos. En **Solicitudes → Recomendar** selecciona hasta tres creadores con un motivo obligatorio. En **Creadores** aprueba o devuelve perfiles a revisión.
10. **Consulta por código.** En **Consulta**, prueba **FUR-101** (selección), **FUR-000** (vacío), **FUR-503** (error recuperable del adaptador) y **hola** (formato inválido).

El botón **Restablecer demo** del pie o del selector de rol recupera los datos iniciales. Los cambios se guardan en `localStorage` con la clave `furrify.demo.v2` y sobreviven a la recarga, no al borrado del almacenamiento del navegador.

## Qué es funcional, qué es simulado y qué sigue pendiente

| Área | En este prototipo | Límite explícito |
|---|---|---|
| Descubrimiento y filtros | Funcional en cliente: búsqueda, categoría, presupuesto aproximado, disponibilidad, guardados y perfiles. | Datos ficticios locales; no hay catálogo real ni permisos de publicación reales. |
| Solicitud | Funcional: validaciones, referencias locales, declaración de edad, folio y persistencia. | La declaración no verifica edad. No se envía nada a un creador real. |
| Cotización y aceptación | Funcional en la simulación: revisión, vigencia, rechazo, aceptación, bloqueo de vencidas y prevención de órdenes duplicadas. | Políticas de acceso, identidad del creador y reglas comerciales definitivas pendientes (D-01, D-02, D-11, D-12). |
| Pago y comisión | Simulación explícita: pago ficticio, recibo local y desglose del 5%. | No hay PayPal, Stripe, tarjetas, credenciales ni dinero real. La comisión no está aprobada (D-08). |
| Expediente e historial | Funcional en cliente con máquina de estados demostrativa. | No sustituye la política definitiva de estados, cancelación, reembolsos o incidencias (D-05, D-09, D-10). |
| Roles | Selector de rol para recorrer comprador, creador y administrador. | No es autenticación ni autorización real. Cualquiera con el navegador puede cambiar de rol. |
| Administración | Curaduría manual de hasta tres creadores con motivos, revisión de perfiles y métricas de los registros ficticios. | No hay identidades de personal, auditoría real ni cifras comerciales reales. |
| Backend | Adaptador local independiente de React y modelos TypeScript. | ASP.NET Core, PostgreSQL, Docker y persistencia multiusuario siguen sin implementarse. |

La [especificación](../product/requirements.es.md) mantiene sus estados de producción. Esta ampliación demuestra categorías y un recorrido transaccional, pero no marca RF-014–RF-023 ni RNF de producción como implementados o aprobados. La fabricación, la logística, el chat y las garantías de entrega siguen fuera de alcance.
