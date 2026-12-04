# Qué ofrece Furrify

[English](overview.md) · Español

Elegir quién puede dar forma a un personaje requiere entender estilos, presupuestos, disponibilidad y confianza. Furrify conecta a compradores adultos con creadores independientes. Facilita el descubrimiento y la contratación; no fabrica los productos. El prototipo local cubre ahora fursuits y accesorios, cosplay y vestuario, e ilustración y arte digital.

La demo de alta fidelidad recorre diez creadores ficticios con búsqueda, categoría, presupuesto aproximado y disponibilidad funcionales. Cada perfil muestra portafolio, servicios, precios orientativos, cupos, plazo, condiciones y revisiones. El comprador guarda perfiles y envía un brief con referencias visuales locales. Un selector de rol demostrativo permite actuar después como el creador elegido para emitir una cotización, volver como comprador para aceptarla y completar un pago simulado. El expediente reúne folio, partes, referencias, términos aceptados, estado de pago, historial y avances ilustrativos.

Todo persiste en el navegador mediante un adaptador local. No hay autenticación, backend, base de datos, servicio externo ni dinero real. El panel administrativo calcula sus métricas solo con esos registros ficticios y publica hasta tres recomendaciones manuales justificadas por solicitud. FUR-101, FUR-000 y FUR-503 siguen disponibles en **Consulta** para los escenarios originales.

Comprador y creador siguen siendo las contrapartes comerciales. Fabricación, garantías de entrega, logística avanzada, chat e integración de pagos reales quedan fuera del prototipo. Queda por decidir el acceso y la política de edad, la compartición de datos, la identidad del creador, las reglas comerciales definitivas y las políticas de estado. [Probar la demostración](demo-guide.es.md).

La especificación funcional está en los [requisitos](../product/requirements.es.md), la [arquitectura](../architecture/overview.es.md) y el [registro de decisiones](decisions.es.md). La ampliación demostrativa no cambia el estado de aprobación ni de implementación de los requisitos de producción.

## Qué demuestra el prototipo y qué falta para un piloto

| Etapa | Qué se puede demostrar | Qué exige el piloto real |
|---|---|---|
| Descubrimiento | Comparar obras ficticias, especialidades, países, bandas de precio y disponibilidad; buscar y filtrar el directorio. | Incorporar creadores reales y registrar, actualizar y revocar permisos de perfiles y obras. |
| Decisión del comprador | Guardar perfiles y describir un proyecto con categoría, producto, presupuesto, moneda, plazo, referencias y declaración de edad. | Resolver acceso, recuperación de cuenta o enlace y política de mayoría de edad (D-01/02). |
| Cotización y aceptación | El panel del creador emite una revisión con alcance, precio y vigencia; el comprador acepta o rechaza; se bloquean cotizaciones vencidas y órdenes duplicadas. | Aplicar identidad del creador y propiedad de recursos, y aprobar la política definitiva de cotización y acceso (D-11, D-12). |
| Contratación | Crear una orden única desde la cotización aceptada con términos congelados, estado e historial. | Persistir en PostgreSQL con autorización por titular, control de concurrencia y revisión del equipo cuando corresponda. |
| Pago | Simular el pago y mostrar el desglose propuesto del 5%. | Aprobar la política de destinatario y comisión, integrar un proveedor real y verificar Sandbox por separado (D-08, D-09). |
| Administración | Curar hasta tres creadores justificados, revisar perfiles y calcular métricas con registros ficticios. | Identidad del personal, autorización, auditoría y política operativa (D-02, D-03, D-05). |
| Presentación entre partes | La demo mantiene ficticias las identidades de comprador y creador. | Aprobar el consentimiento por destinatario y registrar presentaciones antes de compartir datos de contacto (D-03/04). |

Para evaluar la demo, pide a un comprador que encuentre un creador, envíe una solicitud, cambie al rol creador para cotizar y después acepte y simule el pago como comprador. Pídele que explique la diferencia entre un perfil guardado, una cotización y una orden formada. Las pruebas de navegador recorren ese mismo flujo; la comprensión y la utilidad requieren observar a evaluadores durante la presentación.
