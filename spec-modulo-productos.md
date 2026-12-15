# Spec: Módulo de creación y configuración de productos

**Estado:** Borrador  
**Fecha:** Junio 2026  
**Área:** Configuración del sistema / Producción

---

## Problema

El sistema actual no tiene una forma estructurada de definir qué pasos de producción requiere cada tipo de producto (etiquetas, libros, tarjetas, etc.). Cuando se aprueba una cotización y hay que generar órdenes de trabajo, el operario no sabe qué información registrar ni en qué orden, lo que genera inconsistencias entre órdenes y pérdida de tiempo buscando datos dispersos.

Sin un modelo de producto configurable, cada orden de trabajo es un documento libre sin estructura, lo que hace imposible estandarizar procesos, medir tiempos por fase, o detectar cuellos de botella en producción.

---

## Objetivos

1. Que cualquier tipo de producto impreso pueda ser configurado con sus propias fases de producción y campos específicos, sin necesidad de cambios en el código.
2. Que al generar una orden de trabajo desde una cotización aprobada, el formulario de la OT sea generado automáticamente a partir de la configuración del producto.
3. Que cada ítem de una cotización genere su propia OT independiente, incluso cuando varios ítems son del mismo producto base.
4. Que la configuración del producto quede versionada en el momento de crear la OT, de modo que cambios futuros al producto no afecten órdenes ya existentes.

---

## No-objetivos (v1)

- **Dependencias entre fases**: No se modelarán bloqueos del tipo "la fase de acabados no puede comenzar hasta que máquina esté completa". Eso es lógica de flujo de producción, fuera de alcance por ahora.
- **Aprobaciones internas por fase**: No hay un flujo de aprobación (supervisor firma cada fase). Se puede agregar en v2 una vez que el modelo de fases esté estabilizado.
- **Registro de tiempos**: No se medirá cuánto tardó cada fase. Es una métrica de producción valiosa, pero requiere su propio modelo de tracking.
- **Importar productos desde plantillas globales**: Cada empresa configura sus productos desde cero. No hay una biblioteca compartida de productos entre clientes.
- **Historial de versiones del producto**: Se guarda un snapshot por OT, pero no habrá una pantalla de historial de versiones del producto en sí.

---

## Usuarios

**Administrador / dueño del sistema**  
Configura los productos una vez. Entiende los procesos de producción y sabe qué información necesita cada tipo de trabajo.

**Operario / encargado de producción**  
Llena las órdenes de trabajo. Necesita que el formulario le diga exactamente qué datos ingresar, sin tener que recordar qué aplica a cada tipo de trabajo.

**Vendedor / cotizador**  
Crea cotizaciones eligiendo productos del catálogo. No configura productos, pero depende de que el catálogo esté bien definido para poder cotizar correctamente.

---

## Historias de usuario

### Administrador

- Como administrador, quiero crear un nuevo tipo de producto definiendo su nombre, precio mínimo y fases de producción, para que todos los trabajos de ese tipo sigan el mismo proceso.
- Como administrador, quiero agregar campos configurables a cada fase (texto, selección, tabla, etc.), para que el operario sepa exactamente qué datos registrar en cada paso.
- Como administrador, quiero reordenar las fases arrastrándolas, para ajustar el orden del proceso sin tener que recrear el producto.
- Como administrador, quiero definir opciones predefinidas para campos de tipo "selección" (ej. "cliente / propio" para el campo Diseño), para estandarizar las respuestas posibles.
- Como administrador, quiero editar un producto existente sin que eso afecte órdenes de trabajo ya creadas, para poder ajustar procesos sin romper el historial.

### Operario

- Como operario, quiero que al abrir una OT el formulario ya esté estructurado según el tipo de producto, para no tener que decidir qué campos llenar.
- Como operario, quiero navegar fase por fase dentro de la OT, para mantener el foco en un paso a la vez sin perderme en el formulario completo.
- Como operario, quiero agregar filas a tablas de materiales y acabados, para registrar todos los insumos reales aunque difieran de los predeterminados.
- Como operario, quiero marcar una fase como completa antes de pasar a la siguiente, para que el sistema refleje el avance real de la orden.

### Vendedor

- Como vendedor, quiero elegir un producto del catálogo al crear una cotización, para que el precio mínimo y la descripción del producto se precarguen automáticamente.
- Como vendedor, quiero que al agregar varios ítems del mismo tipo de producto a una cotización (ej. 6 etiquetas distintas), cada ítem sea independiente, para que producción pueda gestionar cada variante por separado.

---

## Requerimientos

### P0 — Debe tener para lanzar

**Configuración del producto**

- El administrador puede crear un producto con nombre y precio mínimo.
- El producto tiene una lista ordenada de fases de producción.
- Las fases se pueden agregar, renombrar, reordenar (drag & drop) y eliminar.
- Cada fase puede tener entre 0 y N campos configurables.
- Tipos de campo soportados en v1:
  - **Texto libre**: entrada de texto sin restricción
  - **Número**: valor numérico
  - **Selección única**: dropdown u opciones tipo radio con valores predefinidos por el administrador
  - **Multi-selección**: checkboxes o chips con valores predefinidos
  - **Usuario**: selector del listado de empleados del sistema
  - **Tabla**: filas dinámicas con columnas configurables (ej. Material / Cantidad / Unidad)
- Cada campo tiene nombre, tipo, y flag de obligatorio/opcional.
- El administrador puede guardar y editar el producto.

**Snapshot al crear OT**

- Al generar una OT desde una cotización aprobada, el sistema guarda una copia inmutable de la configuración del producto en el momento de creación (fases + campos + tipos + opciones).
- Los cambios futuros al producto no modifican OTs ya existentes.
- La OT muestra en su encabezado la referencia al producto original, pero opera sobre el snapshot.

**Generación de OTs desde cotización**

- Al aprobar una cotización, el sistema genera una OT por cada ítem de la cotización.
- Cada OT hereda: producto base (snapshot), descripción del ítem, cantidad, cliente.
- Si una cotización tiene 6 ítems del mismo producto, se generan 6 OTs independientes, cada una identificada por su ítem (ej. "Etiqueta — Chorizo Italiano").

**Formulario de OT**

- El formulario de la OT presenta las fases del producto como pasos navegables (tabs o stepper).
- El operario puede navegar libremente entre fases.
- Al completar la última fase, la OT puede marcarse como completa.
- Campos de tipo tabla permiten agregar y eliminar filas dinámicamente.

---

### P1 — Importante, no bloqueante para lanzar

- **Fase con descripción/instrucciones**: el administrador puede agregar texto de ayuda a una fase (ej. "Verificar que el troquel esté en el cajón B").
- **Campo de tipo booleano (Sí/No)**: para preguntas simples como "¿requiere troquelado?".
- **Campos condicionales básicos**: mostrar/ocultar un campo según el valor de otro (ej. si "requiere troquelado = No", ocultar los campos de troquel).
- **Duplicar producto**: clonar un producto existente como base para uno nuevo.
- **Vista previa del formulario de OT** desde la pantalla de configuración del producto, sin tener que crear una cotización real.
- **Archivado de productos**: desactivar un producto sin eliminarlo, para que no aparezca en nuevas cotizaciones pero siga siendo accesible en el historial.

---

### P2 — Futuras consideraciones

- **Dependencias entre fases**: bloquear el inicio de una fase hasta que otra esté completa.
- **Responsable por fase**: asignar un empleado responsable de cada fase al crear la OT.
- **Registro de tiempo por fase**: marcar inicio y fin de cada fase para medir tiempos de producción.
- **Plantillas de productos globales**: biblioteca compartida de productos de referencia que se pueden importar y personalizar.
- **Historial de versiones del producto**: ver los cambios de configuración del producto a lo largo del tiempo.
- **Costo de materiales por fase**: asociar materiales del inventario a cada fase y calcular costo estimado de la OT.

---

## Criterios de aceptación (P0)

### Crear producto
- [ ] El formulario requiere nombre del producto para poder guardar.
- [ ] Se puede guardar un producto sin fases (producto mínimo válido).
- [ ] Las fases se guardan en el orden definido por el administrador.
- [ ] Si se elimina una fase, sus campos se eliminan también.
- [ ] No se pueden tener dos campos con el mismo nombre dentro de la misma fase.
- [ ] Un campo de tipo "Selección" requiere al menos una opción para poder guardarse.
- [ ] Un campo de tipo "Tabla" requiere al menos una columna para poder guardarse.

### Editar producto
- [ ] Los cambios a un producto no modifican OTs existentes que usaron ese producto.
- [ ] Al guardar cambios, el sistema crea internamente una nueva versión del producto.
- [ ] La pantalla de edición muestra el estado actual del producto, no el snapshot de ninguna OT.

### Snapshot en OT
- [ ] La OT almacena el snapshot completo: fases, campos, tipos, opciones, orden.
- [ ] Si el producto original es editado o eliminado, la OT sigue mostrando correctamente sus campos.
- [ ] El snapshot incluye metadatos: versión, fecha de snapshot, nombre del producto al momento de creación.

### Generación de OTs
- [ ] Al aprobar una cotización con N ítems, se generan exactamente N OTs.
- [ ] Cada OT está identificada con el nombre del ítem de la cotización.
- [ ] OTs de ítems del mismo producto tienen la misma estructura de fases pero valores independientes.
- [ ] Las OTs generadas quedan en estado "Pendiente" hasta que el operario las complete.

### Formulario de OT
- [ ] El formulario muestra las fases en el orden configurado en el producto.
- [ ] Todos los campos definidos en cada fase aparecen en la fase correspondiente.
- [ ] Los campos obligatorios están marcados visualmente.
- [ ] El sistema no bloquea el avance entre fases si hay campos obligatorios vacíos en v1 (solo los marca visualmente).
- [ ] Los campos de tabla permiten agregar filas ilimitadas y eliminar cualquier fila.
- [ ] Al marcar la OT como completa, el estado cambia a "Completa" en la lista de OTs.

---

## Métricas de éxito

### Indicadores tempranos (primera semana post-lanzamiento)
- **Adopción**: al menos el 80% de las cotizaciones nuevas usan un producto configurado (vs. productos genéricos o entrada manual).
- **Tasa de completitud de OTs**: al menos el 70% de las OTs generadas son marcadas como completas dentro de los 5 días hábiles.
- **Tiempo de configuración de producto**: el administrador puede configurar un producto nuevo (con 5 fases y sus campos) en menos de 10 minutos.

### Indicadores tardíos (primer mes)
- **Reducción de errores en OTs**: reducción del 50% en órdenes con información incompleta respecto al proceso manual anterior.
- **Satisfacción del operario**: en una encuesta interna, al menos 7/10 de calificación promedio sobre "¿el formulario de OT tiene toda la información que necesitás?".

---

## Preguntas abiertas

| # | Pregunta | Quién resuelve | ¿Bloqueante? |
|---|----------|---------------|--------------|
| 1 | ¿El precio mínimo del producto se traslada automáticamente a la cotización como precio base, o es solo referencial? | Producto + Ventas | Sí — antes de integrar con cotizaciones |
| 2 | ¿Puede haber un mismo campo en múltiples fases, o cada campo vive únicamente en una fase? | Diseño | No — la solución más simple (un campo por fase) es suficiente para v1 |
| 3 | ¿Quién puede crear y editar productos: solo el admin, o también roles intermedios? | Negocio | No — pero afecta el modelo de permisos |
| 4 | ¿El operario puede agregar comentarios libres a una fase aunque no haya un campo de texto definido? | UX | No |
| 5 | ¿Las columnas de una tabla tienen tipos (texto, número) o siempre son texto libre? | Ingeniería | No — para v1 puede ser texto libre, los tipos se agregan en v2 |
| 6 | ¿Qué pasa si se aprueba una cotización de un producto que fue archivado? ¿La OT se genera igual? | Ingeniería | Sí — antes de implementar el archivado |

---

## Consideraciones de timeline

- **Dependencia principal**: el módulo de productos debe estar completo antes de construir la generación automática de OTs desde cotizaciones. No se puede paralelizar.
- **Riesgo de alcance**: los tipos de campo Tabla y Condicionales son los más complejos de implementar. Si hay presión de tiempo, Tabla puede simplificarse a texto libre con un formato sugerido, y Condicionales se mueve a P2.
- **Sugerencia de fases**:
  - **Fase 1**: CRUD de productos con fases y campos simples (texto, selección, usuario). Sin tablas. Permite validar el modelo de datos con casos reales.
  - **Fase 2**: Tipos de campo tabla + snapshot + generación de OTs desde cotización aprobada.
  - **Fase 3**: P1s (condicionales, vista previa, duplicar, archivar).
