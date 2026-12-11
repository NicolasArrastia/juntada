# Juntada? — Plan de producto y desarrollo

> Herramienta local para organizar horarios compartidos. React + TypeScript + Vite.
> Todos los datos viven en `localStorage`. No hay servidor, cuentas ni sincronización.

---

## 1. Qué es y para qué

**Juntada?** muestra, de un vistazo, cuándo puede encontrarse un grupo de personas.
Cada persona carga sus actividades y cada actividad tiene un estado de disponibilidad.
La vista de calendario cruza esas actividades y pinta cada franja horaria según cuántas
personas están libres y qué estados condicionan el encuentro.

### Objetivo principal

Responder una sola pregunta: **"¿cuándo nos podemos juntar?"** sin tener que comparar
calendarios a mano ni leer cadenas de mensajes.

### Incluye

- Colección de personas, incluida una persona propia ("Yo").
- Actividades por persona, con nombre opcional, edición y borrado.
- Estados: **No puede**, **Complicado**, **Incierto**.
- Recurrencias semanales, rotativas, anuales y de una sola vez.
- Vista de mes, semana y año.
- Cálculo de disponibilidad por combinación de estados de todas las personas visibles.
- Ocultar/mostrar personas para excluirlas del cálculo.
- Compartir un calendario mediante un link con los datos comprimidos.
- Importación con confirmación, vista previa y opción de actualizar un calendario existente.
- Persistencia y privacidad local.

### No incluye (fuera de alcance)

- Backend, login, cuentas, sincronización realtime.
- Invitaciones nominales, comentarios, chat.
- Edición colaborativa del mismo calendario.
- Zonas horarias múltiples. Se usa la hora local del dispositivo.
- Notificaciones o recordatorios.
- Analítica o rastreo.

---

## 2. Stack y decisiones técnicas

| Área | Decisión |
| --- | --- |
| Build | Vite |
| UI | React 19 + TypeScript estricto |
| Estilos | CSS propio con variables; sin framework de UI |
| Estado | Estado local de React + reducers puntuales; sin state manager externo |
| Persistencia | `localStorage` con validación y migración de versión |
| Fechas | Utilidades propias sobre fechas locales `YYYY-MM-DD`; sin librería de fechas |
| Compresión del link | `lz-string`, `compressToEncodedURIComponent` |
| Iconos | SVG inline propios; sin librería de iconos |
| Tipografías | `@fontsource-variable/bricolage-grotesque` + `@fontsource-variable/instrument-sans` |
| Tests | Vitest para fechas, recurrencias, combinaciones y codec de compartir |

### Principios técnicos

1. **Local first.** El primer render lee `localStorage` de forma sincrónica. No hay flash
   de datos vacíos ni estado de carga.
2. **Cálculo puro y testeable.** Recurrencias, disponibilidad y codec viven en `src/lib/`,
   sin dependencias de React.
3. **Una fuente de verdad.** Las personas y sus actividades viven en `AppData`.
   La UI (vista, fecha enfocada, modales) es estado efímero separado.
4. **Sin datos sin validar.** Todo lo que entra desde `localStorage` o desde un link se
   sanea antes de mostrarse.
5. **Accesibilidad desde el inicio.** Componentes nativos cuando aportan teclado y lector
   de pantalla; apariencia 100% propia. Foco visible, estados no comunicados solo por color.

---

## 3. Identidad visual

### Concepto

**"La agenda de la heladera, marcada con resaltador."** Una hoja de papel compartida,
con una marca fluorescente sobre los horarios que sirven. El resaltador es a la vez
identidad y función: el color lima significa "todos libres".

La identidad evita los lugares comunes de landing generada: nada de fondo crema con
serif y terracota, nada de negro casi puro con verde ácido, nada de grilla tipo diario
con tipografía condensada y reglas finas, nada de tarjetas SaaS idénticas con sombras
difusas. La calidez viene del lenguaje, los avatares y el gesto de resaltador, no de una
paleta beige.

### Paleta

| Token | Valor | Uso |
| --- | --- | --- |
| `--paper` | `#EEF1E8` | Fondo de la app, papel verde grisáceo |
| `--surface` | `#FBFCF7` | Superficie del calendario, modales, campos |
| `--surface-2` | `#F4F7EE` | Hover, filas, fondos suaves |
| `--ink` | `#1C241F` | Texto principal, botón primario, bordes fuertes |
| `--ink-soft` | `#526057` | Texto secundario |
| `--ink-faint` | `#7A867C` | Metadatos y ayudas |
| `--line` | `#D8DED1` | Bordes y divisores |
| `--line-strong` | `#B8C2B6` | Bordes de controles |
| `--highlighter` | `#D8F25D` | Marca, foco, disponibilidad total |
| `--free` | `#D8F25D` | Todos libres |
| `--maybe` | `#C9D6FF` | Hay inciertos |
| `--hard` | `#FFD58C` | Hay complicados |
| `--busy` | `#F2DDD7` | Alguien no puede (con trama) |
| `--danger` | `#B94136` | Acciones destructivas |
| `--danger-soft` | `#F8E3DF` | Fondo de error/borrado |
| `--success` | `#236A48` | Confirmaciones |
| `--violet` | `#5A4CE0` | Acento secundario puntual, no decorativo |

Textos sobre los colores de disponibilidad: siempre `--ink` (contraste alto).

Colores de persona para avatares y marcas de identidad (no se usan para disponibilidad):

`#FF9B7D`, `#A79BFF`, `#62C7A9`, `#EFBE56`, `#EE93B5`, `#86BFE3`, `#B9D35E`.

### Tipografía

- **Display y cifras grandes:** Bricolage Grotesque Variable, 600–750.
  Tiene personalidad, resulta amable y no es el serif de moda. Tracking negativo en títulos.
- **Interfaz y texto:** Instrument Sans Variable, 400–650.
  Legible en tamaños chicos, con un tono contemporáneo sin ser neutra de plantilla.

Escala:

| Rol | Tamaño | Detalle |
| --- | --- | --- |
| Wordmark | 26–32 px | Bricolage 700, `?` en sticker lima |
| Título de calendario | 26–34 px | Bricolage 650, minúscula española |
| Título de modal | 22–26 px | Bricolage 650 |
| Encabezado de sección | 16–18 px | Instrument Sans 650 |
| Cuerpo | 15 px / 1.5 | Instrument Sans 400 |
| UI y labels | 13–14 px / 1.35 | Instrument Sans 500–600 |
| Micro | 11–12 px | Instrument Sans 500 |
| Números de calendario | 13–15 px | tabulares |

Nunca usar etiquetas en mayúsculas sostenidas con tracking. Las etiquetas van en
capitalización normal. Los meses en español van en minúscula.

### Marca

- Wordmark `Juntada` + signo `?` dentro de un cuadrado lima levemente rotado.
  Es el sticker de heladera de la app y el favicon.
- El resaltador lima aparece en el logo, el foco de teclado y las celdas "todos libres".
- Sin mascotas, sin ilustraciones genéricas, sin emojis decorativos.

### Layout

**Escritorio (≥ 1100 px):** una hoja central de calendario y una columna lateral fija
de personas. La hoja tiene borde de tinta de 1 px y una segunda hoja detrás desplazada
4 px, como una agenda apilada.

```
┌────────────────────────────────────────────────────────────────────┐
│ Juntada?      Tus datos quedan en este navegador     [Compartir]  │
├──────────────────────────────────────────────┬─────────────────────┤
│ ┌──────────────────────────────────────────┐ │ Personas visibles   │
│ │ diciembre 2026     ‹  ›  Hoy  [Mes Sem Año]│ │ ┌─────────────────┐ │
│ │ lun mar mié jue vie sáb dom                │ │ │ Yo      3 act.  │ │
│ │ [ día ][ día ][ día ][ día ][ día ] ...   │ │ │ ...             │ │
│ │ ... 6 semanas ...                         │ │ └─────────────────┘ │
│ │ ─────────────────────────────────────────  │ │ [+ Agregar persona] │
│ │ Detalle del día                            │ │ Cómo leer colores   │
│ │ Mejores ventanas / planes por persona      │ │                     │
│ └──────────────────────────────────────────┘ │                     │
└──────────────────────────────────────────────┴─────────────────────┘
```

**Móvil (< 760 px):** una sola columna. Barra superior compacta con marca y compartir.
Dentro de la hoja, navegación y selector de vista. El panel de personas se abre como
bottom sheet desde un botón "Personas". El detalle del día va debajo de la grilla.
Los modales son bottom sheets a pantalla completa utilitaria (máx. 92vh).

### Principios de diseño

1. El calendario es el protagonista. La decoración no compite con la disponibilidad.
2. El color de disponibilidad se aprende una vez: lima, azul, ámbar, rayas, trama.
3. Un solo gesto fuerte: el resaltador. Todo lo demás es tinta, papel y aire.
4. Densidad con calma: la semana puede ser densa; el resto de la interfaz respira.
5. Copy directo en voseo rioplatense, sin exclamaciones ni marketing.
6. Movimiento solo funcional: abrir/cerrar, copiar, seleccionar. Nada de entradas
   escalonadas por sección. Respetar `prefers-reduced-motion`.

### Revisión contra el default

Antes de construir se verificó que el plan no dependa de recursos genéricos:

- No hay fondo crema + serif + terracota.
- No hay negro casi puro + verde ácido como único acento.
- No hay estética de diario impreso ni tarjetas SaaS con la misma sombra difusa.
- No hay eyebrows en mayúsculas ni separadores con puntos medios.
- La metáfora visual (resaltador sobre agenda) está atada a la función, no al tema.
- La combinación de paleta, tipografía, sticker y hoja apilada no se reutilizaría tal cual
  en otro producto.

---

## 4. Modelo de datos

```ts
type ISODate = string; // "YYYY-MM-DD", fecha local
type Minutes = number; // 0..1440

type EventStatus = "busy" | "hard" | "maybe";
// busy  = No puede
// hard  = Complicado, pero puede
// maybe = Incierto, puede que sí o que no

interface TimeRange {
  start: Minutes;
  end: Minutes;
}

type Schedule =
  | {
      kind: "weekly";
      days: number[]; // 0 = lunes ... 6 = domingo
      /** Rango heredado; se usa si falta `ranges`. */
      start: Minutes;
      end: Minutes;
      allDay: boolean;
      /** Tramos base compartidos por todos los días elegidos. */
      ranges?: TimeRange[];
      /** Tramos propios de un día puntual (0 = lunes). Reemplazan a `ranges`. */
      dayRanges?: Partial<Record<number, TimeRange[]>>;
    }
  | {
      kind: "rotation";
      anchor: ISODate; // primer día del ciclo
      onDays: number; // 1..30
      offDays: number; // 1..30
      start: Minutes;
      end: Minutes;
      allDay: boolean;
    }
  | {
      kind: "annual";
      month: number; // 0..11
      day: number; // 1..31
      start: Minutes;
      end: Minutes;
      allDay: boolean;
    }
  | {
      kind: "once";
      startDate: ISODate;
      endDate: ISODate; // inclusive; igual a startDate si es un solo día
      start: Minutes;
      end: Minutes;
      allDay: boolean;
    };

interface CalendarEvent {
  id: string;
  title?: string;
  status: EventStatus;
  schedule: Schedule;
}

interface Person {
  id: string;
  originId: string; // id original para detectar reimportaciones
  name: string;
  color: string;
  isSelf: boolean;
  visible: boolean;
  events: CalendarEvent[];
}

interface AppData {
  version: 1;
  people: Person[];
}
```

### Reglas de datos

- Siempre existe una persona `isSelf`. Se llama "Yo" hasta que se edite.
- La persona propia no se puede borrar. Las demás sí, con confirmación.
- Una persona puede estar oculta; sigue existiendo y se puede volver a mostrar.
- El nombre de la persona es obligatorio (1–40 caracteres).
- El nombre de una actividad es opcional (máx. 80 caracteres). Si está vacío, la UI
  muestra "Actividad sin nombre".
- Los títulos se muestran como texto de React; nunca como HTML.
- En una misma persona, si dos actividades se superponen, gana el estado más restrictivo:
  `busy > hard > maybe > libre`.
- Una actividad `allDay` cubre de 00:00 a 24:00.
- Los horarios se guardan en minutos desde medianoche y se editan en pasos de 30 minutos.
- Un evento semanal admite varios tramos por día (por ejemplo, 09:00–13:00 y
  17:00–19:30) y un horario distinto para días puntuales.
- Cada tramo debe tener `end` mayor que `start`. No se admiten eventos que crucen medianoche.
- Los tramos superpuestos se ordenan y se fusionan al guardar.
- `start`/`end` siguen existiendo para datos viejos: si falta `ranges`, se usan como
  el único tramo base.
- Los rangos de una sola vez son inclusivos en ambas fechas.
- Un evento anual del 29 de febrero solo ocurre en años bisiestos.

---

## 5. Recurrencias

### Semanal

Se repite en los días seleccionados, dentro de los tramos horarios configurados. Ejemplo:
lunes a viernes, 09:00–13:00 y 17:00–19:30. Un día puntual puede tener su propio
horario; por ejemplo, los lunes de 10:00–14:00 y 18:00–20:30. El horario especial
reemplaza al general solo en ese día.

### Rotativa

Ciclo de `onDays` días activos seguidos de `offDays` días inactivos, contando desde
`anchor`. Se calcula con diferencia de días calendario en UTC para evitar saltos por
horario de verano. Funciona también para fechas anteriores al ancla usando módulo
positivo. Ejemplo: 2 días sí, 2 no; 4 sí, 2 no.

### Anual

Se repite cada año en `month/day`. Ejemplo: 1 de abril, todo el día.

### Una sola vez

Ocurre entre `startDate` y `endDate`, inclusive. Sirve para un cumpleaños puntual,
unas vacaciones o un viaje. Si el rango tiene varios días, la ventana horaria se aplica
a cada día; para vacaciones se usa "Todo el día".

### Resumen legible

Cada evento genera una descripción corta reutilizable en listas y vistas previas:

- "Lunes a viernes, 09:00–18:00"
- "Martes a viernes, 09:00–13:00 y 17:00–19:30; Lunes, 10:00–14:00 y 18:00–20:30"
- "Sábados, todo el día"
- "Rotación 2 sí / 2 no, 08:00–20:00"
- "Cada 1 de abril, todo el día"
- "Del 5 al 12 de enero, todo el día"
- "14 de febrero de 2027, 20:00–23:00"

---

## 6. Motor de disponibilidad

### Resolución

- Franja base: **30 minutos**.
- Cada día tiene 48 franjas.
- La vista semanal muestra las 48 franjas y permite leer el detalle exacto.
- La vista mensual resume el día en 8 bloques de 3 horas para el mini gráfico.
- La vista anual resume el día con su mejor momento.

### Estado por persona y franja

Se parte de "libre" y se aplican las actividades que ocurren ese día. Para cada
franja se toma el estado más restrictivo. Una actividad de todo el día cubre todo.

### Combinación del grupo

Para cada franja se cuentan las personas visibles en cada estado:

```ts
interface SlotCombination {
  kind: "free" | "maybe" | "hard" | "mixed" | "blocked" | "none";
  free: number;
  hard: number;
  maybe: number;
  busy: number;
  total: number;
}
```

Regla de clasificación:

1. Sin personas visibles → `none`.
2. Alguien `busy` → `blocked` (no pueden todos).
3. Hay `hard` y `maybe` → `mixed`.
4. Solo `hard` → `hard`.
5. Solo `maybe` → `maybe`.
6. Todos libres → `free`.

### Cómo se comunica cada combinación

El color comunica la peor condición del grupo. El número comunica cuántos están libres.

| Combinación | Color | Etiqueta | Semana |
| --- | --- | --- | --- |
| Todos libres | Lima `#D8F25D` | "Todos libres" | `4/4` |
| Solo inciertos | Azul `#C9D6FF` | "Hay inciertos" | `3/4` |
| Solo complicados | Ámbar `#FFD58C` | "Hay complicados" | `3/4` |
| Inciertos + complicados | Rayas azul/ámbar | "Mezcla de estados" | `2/4` |
| Alguien no puede | Trama roja suave | "Alguien no puede" | `3/4` |
| Sin personas visibles | Neutro | "Sin personas visibles" | — |

Las combinaciones posibles son tantas como personas y estados, por eso el sistema
combina dos dimensiones: **color por peor estado** y **número por cantidad de libres**.
Así ninguna combinación queda fuera, sin necesitar una paleta infinita.

En la vista semanal cada celda muestra `libres/total`. Al tocar una celda se abre el
detalle con el estado y las actividades de cada persona en ese horario.

### Mejores ventanas

Se agrupan franjas contiguas no bloqueadas con el mismo `kind`. Cada ventana recibe
un puntaje:

```
rank: free 3 > maybe 2 > hard 1 > mixed 0.5
score = rank * 100 + proporciónLibre * 50 + duraciónEnHoras (máx. 4)
```

Se muestran hasta tres ventanas por día, ordenadas por puntaje. Si todas las franjas
están bloqueadas, el día no tiene ventana y se informa.

### Rendimiento

- Se calcula por día una vez por render relevante y se memoiza.
- Mes: 42 días × 48 franjas × personas.
- Año: 365 días, con el mismo motor.
- El volumen esperado (≤ 20 personas, ≤ 50 actividades por persona) es bajo.
- Visibilidad, edición y borrado recalculan al instante.

---

## 7. Vistas de calendario

### Mes

- Grilla de 6 semanas, lunes a domingo.
- Cada día muestra número, mini tira de 8 bloques (3 h) y un resumen accesible.
- Hoy tiene el número en un círculo de tinta.
- Día seleccionado con contorno interior y detalle debajo.
- Días de meses vecinos atenuados; al tocarlos se navega al mes correspondiente.
- En móvil, la tira se mantiene legible y el detalle aparece bajo la grilla.

### Semana

- 7 columnas × 48 filas de 30 minutos; columna de hora fija.
- Cabecera con día, número y acceso al día.
- Cada celda muestra el color de combinación y `libres/total`.
- Scroll interno; arranca cerca de las 08:00.
- Navegación por teclado con flechas (roving tabindex): una sola celda entra en el
  orden de tabulación; las flechas mueven el foco por día y franja.
- En móvil la grilla se desplaza horizontalmente con columna de hora fija.
- Tocar una celda actualiza el detalle: estado por persona, actividades y ventanas.

### Año

- 12 mini calendarios. Cada día es un punto con el color de su mejor combinación.
- El mes completo es un botón: abre la vista mensual de ese mes.
- Resumen breve: "Cada punto marca el mejor momento del día."
- Hoy y el mes actual se distinguen.
- En móvil, una columna o dos según ancho; los meses se apilan.

### Detalle del día

Siempre visible bajo la grilla (no es un modal):

1. Encabezado con fecha completa.
2. Si hay una franja enfocada: hora y combinación exacta.
3. Estado de cada persona visible para esa franja, con sus actividades.
4. "Mejores ventanas" del día.
5. Planes visibles del día por persona.
6. Estado vacío cuando nadie tiene planes: "Todo el día está libre" con acceso para
   agregar una actividad propia.

### Navegación

- `‹` y `›` avanzan según la vista: un mes, una semana o un año.
- "Hoy" vuelve a la fecha actual.
- Cambiar de vista conserva la fecha enfocada.
- La vista y la fecha se recuerdan en `localStorage` (preferencia de UI, sin datos sensibles).

---

## 8. Personas y actividades

### Panel de personas

- En escritorio, columna lateral fija con scroll propio.
- En móvil, bottom sheet abierto desde "Personas" y botón con contador.
- Cada tarjeta muestra: avatar con iniciales, nombre, cantidad de actividades,
  control visible/oculto, acceso a compartir y acordeón de actividades.
- La persona propia se identifica con "Vos" en una etiqueta.
- Botón "Agregar persona".

### Visibilidad

- Control custom tipo switch, con etiqueta accesible "Mostrar a Ana en el calendario".
- Ocultar una persona la excluye de todos los cálculos y del detalle.
- Si no queda ninguna visible, el calendario muestra un estado guía y un botón para
  abrir el panel de personas.

### Alta y edición de personas

Modal con:
- Nombre.
- Color de identidad (6–7 muestras).
- Guardar / Cancelar.
- En edición, acceso a borrar (excepto la persona propia).

### Alta y edición de actividades

Modal/bottom sheet con:

- Nombre (opcional).
- Estado: tres tarjetas seleccionables con punto de color:
  - No puede — "No está disponible".
  - Complicado — "Puede, con esfuerzo".
  - Incierto — "Todavía no sabe".
- Repetición: Semanal / Rotativa / Anual / Una vez.
- Campos dinámicos:
  - **Semanal:** selector de días, todo el día, horario general con varios tramos y
    horarios especiales por día.
  - **Rotativa:** días activos, días libres, fecha de inicio del ciclo, horario.
  - **Anual:** mes, día, todo el día, horario.
  - **Una vez:** desde, hasta (opcional), todo el día, horario.
- Vista previa en vivo: "Lunes a viernes, 09:00–18:00".
- Guardar y Cancelar fijos.
- En edición, "Borrar actividad" con confirmación.

### Horarios

- Pasos de 30 minutos.
- Selectores custom de hora y minutos, no inputs de tiempo nativos inconsistentes.
- Un evento semanal puede tener varios tramos por día ("Agregar corte").
- "Algún día tiene otro horario" agrega un horario propio por día; si coincide con el
  general, se descarta al guardar.
- Validación: fin mayor que inicio en cada tramo.
- "Todo el día" oculta los selectores.

### Confirmaciones destructivas

Un único diálogo reutilizable para:
- Borrar actividad.
- Borrar persona.
- Borrar todos los datos locales.

Siempre explica qué se pierde y usa un botón rojo explícito. Nunca borra con un solo clic.

---

## 9. Compartir

### Flujo

1. Desde la barra superior: elegir una persona para compartir.
   Desde la tarjeta de una persona: se saltea la elección.
2. Opciones:
   - **Incluir títulos de actividades** (switch, activado por defecto).
     Si se desactiva, el código lleva horarios y estados sin títulos de actividades.
     El nombre del calendario se comparte siempre.
   - **Nombre para enviar**. Precargado con el nombre de la persona; editable sin
     modificar el nombre local. Siempre viaja en el link.
3. Botón "Copiar link". Se compone el código, se comprime y se copia.
4. Se muestra el link en un campo de solo lectura, con opción de copiar otra vez.
5. Si el portapapeles falla, el link queda visible y seleccionable con un mensaje claro.

### Formato del link

```
https://<host>/<base>/#/importar?c=<datos-comprimidos>
```

El nombre no viaja como parámetro aparte: va dentro del código. Así no se puede
desincronizar el nombre de los datos. Los links viejos sin nombre se siguen leyendo
y piden un nombre al importar.
El código usa LZString `compressToEncodedURIComponent`, seguro para URLs.

### Payload

```ts
interface SharedCalendar {
  v: 1;
  id: string;          // originId de la persona
  name?: string;       // siempre presente en links nuevos; opcional por compatibilidad
  events: Array<{
    title?: string;    // ausente si se ocultaron los títulos
    status: EventStatus;
    schedule: Schedule;
  }>;
}
```

- `v` permite migraciones futuras.
- El switch de títulos elimina solo los títulos antes de comprimir; el nombre queda.
- Los IDs de eventos no se comparten; se regeneran al importar.
- El código no se firma: es un transporte, no una fuente de confianza.

### Privacidad y seguridad

- El link contiene datos de calendario. Cualquiera que lo tenga puede leerlos.
- El nombre del calendario siempre viaja en el link.
- La UI lo advierte antes de copiar cuando se incluyen títulos.
- Al importar, no se ejecuta nada del payload: se valida y se reconstruyen objetos.
- Límites de importación: payload comprimido máx. 64 KB, hasta 300 actividades,
  nombre ≤ 40, título ≤ 80, valores de horario y fechas válidos, tipos de recurrencia
  conocidos. Un payload inválido muestra un error amable.
- La app escapa todo texto por React. No hay `dangerouslySetInnerHTML`.

### Importación

Ruta por hash: `#/importar?c=...`.

- Pantalla dedicada con la marca.
- Si el codec falla: "No pudimos leer este link" y salida a la app.
- Si es válido: vista previa con nombre o "Calendario sin nombre", cantidad de
  actividades, si incluye nombres y hasta cuatro actividades de muestra.
- Campo para nombrar el calendario en la colección propia (precargado o vacío en anónimo).
- Botón "Agregar a mis personas".
- Si ya existe una persona con el mismo `originId`, se ofrece **Actualizar actividades**
  en lugar de duplicar. Se conservan nombre local, color y visibilidad.
- Al agregar: la persona queda visible, se limpia el hash y se muestra un toast.
- "Ahora no" vuelve a la app sin cambios.

---

## 10. Persistencia

- `juntada.data.v1`: `AppData`.
- `juntada.ui.v1`: vista activa y fecha enfocada.
- Guardado con debounce corto (100–200 ms) y `try/catch`.
- Si el JSON está corrupto o no valida, se descarta y se arranca con la persona "Yo".
- Si falla el guardado (cuota), se avisa con un toast y no se pierde el estado en memoria.
- No se sincroniza entre pestañas en esta versión.
- Acción "Borrar todos los datos" con confirmación en el pie del panel de personas.
  Deja la app como nueva.

---

## 11. Componentes custom

Ningún control nativo queda sin estilizar. Inventario:

- `Logo` y `StickerQuestion`
- `Button` (primary, secondary, ghost, danger)
- `IconButton`
- `Avatar`
- `Badge` / `Chip`
- `StatusDot`
- `Switch`
- `SegmentedControl`
- `Modal` / `Sheet` responsive con foco atrapado
- `ConfirmDialog`
- `Field` + `TextInput`
- `SelectField` (select nativo estilizado con chevron custom)
- `DateField` (input de fecha estilizado, `lang="es-AR"`)
- `TimeRangeField` (selectores custom de hora/minutos)
- `DayPicker` (chips L–D)
- `ColorSwatches` (radio group)
- `NumberStepper` (rotación)
- `Toast`
- `PersonCard`
- `PeoplePanel`
- `PersonEditor`
- `EventEditor`
- `ShareSheet`
- `ImportView`
- `CalendarToolbar`
- `MonthView`
- `WeekView`
- `YearView`
- `DayDetail`
- `AvailabilityLegend`
- `EmptyState`

Cada uno con estados hover, focus visible, active, disabled y reduced motion.

---

## 12. UX y accesibilidad

### Reglas de interacción

- Toda acción tiene un resultado visible o un toast.
- Los botones dicen qué hacen: "Guardar cambios", "Copiar link", "Agregar persona".
- El mismo concepto conserva el mismo nombre en toda la app: "actividad", "persona",
  "calendario", "link".
- No hay modales encadenados innecesarios. Confirmación solo para acciones destructivas.
- El link se puede copiar incluso si el portapapeles moderno falla.
- Las opciones de compartir explican qué información incluye el código.

### Accesibilidad

- HTML semántico: `header`, `main`, `aside`, `nav`, `section`, `button`, `label`.
- Foco visible de 3 px lima con contorno de tinta.
- Modales con `role="dialog"`, `aria-modal`, título asociado, foco inicial, escape,
  trampa de foco y restauración del foco.
- Bloqueo de scroll con contador para modales apilados.
- Toasts con `aria-live="polite"`.
- Switch con `role="switch"` y `aria-checked`.
- Colores de disponibilidad acompañados de patrón, número y texto accesible.
- Cada celda del calendario tiene un `aria-label` que resume fecha, combinación y hora.
- Navegación semanal con roving tabindex y flechas; sin 336 paradas de tabulación.
- Contraste mínimo AA para texto; tamaños táctiles cómodos en móvil.
- `prefers-reduced-motion: reduce` desactiva transiciones.

### Responsive

- 360 px: barra compacta, mes legible, detalle debajo, sheets.
- 768 px: mes más aireado, semana con scroll, panel de personas en sheet.
- 1100 px: layout de dos columnas con panel fijo.
- 1440 px: ancho máximo controlado; el calendario no se estira sin sentido.

---

## 13. Estructura de archivos

```
juntadita/
├── PLAN.md
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── public/
│   └── favicon.svg
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── types.ts
    ├── styles/
    │   ├── tokens.css
    │   ├── base.css
    │   ├── components.css
    │   ├── calendar.css
    │   └── responsive.css
    ├── lib/
    │   ├── date.ts
    │   ├── id.ts
    │   ├── events.ts
    │   ├── availability.ts
    │   ├── share.ts
    │   ├── storage.ts
    │   ├── clipboard.ts
    │   └── *.test.ts
    ├── state/
    │   ├── useAppData.ts
    │   ├── useUiState.ts
    │   └── useImportRoute.ts
    ├── components/
    │   ├── ui/...
    │   ├── people/...
    │   ├── calendar/...
    │   ├── share/...
    │   └── icons.tsx
    └── views/
        ├── AppView.tsx
        └── ImportView.tsx
```

---

## 14. Plan de ejecución

### Fase 1 — Base

1. Scaffold Vite + React + TypeScript.
2. Instalar tipografías y `lz-string`.
3. Tokens, reset, tipografía y utilidades de fecha.
4. Tipos, datos iniciales y persistencia.

### Fase 2 — Dominio

5. Recurrencias y resumen legible.
6. Motor de disponibilidad y combinaciones.
7. Codec de compartir con sanitización.
8. Tests unitarios del dominio.

### Fase 3 — Interfaz

9. Componentes base custom.
10. Shell, barra superior, panel de personas.
11. Alta/edición de personas y actividades.
12. Vistas mes, semana y año.
13. Detalle del día.
14. Leyenda.

### Fase 4 — Compartir

15. Share sheet, generación, copiado y fallback.
16. Pantalla de importación, vista previa, validación y actualización.

### Fase 5 — Pulido

17. Responsive fino en 360, 390, 768, 1024, 1440.
18. Accesibilidad: foco, teclado, aria, reduced motion.
19. Estados vacíos, errores, toasts y confirmaciones.
20. Build de producción.
21. Capturas con Playwright en escritorio y móvil; crítica visual y ajustes.

---

## 15. Verificación manual

- [ ] Alta, edición y borrado de personas.
- [ ] Alta, edición y borrado de actividades con nombre y sin nombre.
- [ ] Semanal: varios días, varios tramos por día y todo el día.
- [ ] Semanal: horario especial por día.
- [ ] Rotativa: 2 sí / 2 no y 4 sí / 2 no, con fechas antes y después del ancla.
- [ ] Anual: 1 de abril y 29 de febrero en año bisiesto/no bisiesto.
- [ ] Una vez: un día y rango de varios días.
- [ ] Superposición de actividades por persona.
- [ ] Ocultar y mostrar personas recalcula al instante.
- [ ] Mes, semana y año navegan y conservan la fecha.
- [ ] Semana muestra 48 franjas y detalle por persona.
- [ ] Colores, tramas y conteos representan todas las combinaciones.
- [ ] Detalle de día y de franja.
- [ ] Compartir con o sin títulos de actividades; el nombre del calendario viaja siempre.
- [ ] Copiar link; fallback manual.
- [ ] Abrir link: vista previa, cancelar, agregar.
- [ ] Importar dos veces el mismo calendario ofrece actualizar.
- [ ] Link inválido muestra error sin romper la app.
- [ ] Recargar conserva datos y vista.
- [ ] Borrar todos los datos deja la app limpia.
- [ ] Navegación completa por teclado.
- [ ] Layout cómodo en 360 px y 1440 px.
- [ ] `npm run build` y tests pasan.

---

## 16. Riesgos y mitigaciones

| Riesgo | Mitigación |
| --- | --- |
| Link demasiado largo | Compresión LZ; payload compacto; se muestra y se copia igual |
| Pérdida de datos al limpiar navegador | Aviso visible de almacenamiento local; no se promete sincronización |
| Payload malicioso o corrupto | Validación estricta, límites, reconstrucción de objetos, sin HTML |
| Ambigüedad "incierto" vs "complicado" | Etiquetas con microcopy y leyenda siempre disponible |
| Exceso de colores | Color por peor estado + patrón + conteo; paleta funcional acotada |
| Grilla semanal difícil en móvil | Scroll horizontal, columna fija y detalle táctil |
| Títulos privados en link compartido | El switch de títulos los elimina antes de comprimir; el nombre del calendario se mantiene |
| Cálculo costoso en vista anual | Motor puro memoizado; volumen esperado bajo |
| Fechas y DST | Fechas locales `YYYY-MM-DD`; diferencia de días en UTC |

---

## 17. Criterio de terminado

La app está terminada cuando una persona puede:

1. Abrirla y entender en menos de un minuto que muestra cuándo se puede juntar.
2. Cargar su calendario y el de dos o tres personas sin instrucciones externas.
3. Ver en el mes, la semana y el año los horarios posibles, los inciertos y los
   complicados, con una leyenda clara.
4. Ocultar a alguien y ver el cambio inmediato.
5. Compartir su calendario con o sin títulos de actividades.
6. Abrir un link compartido, entender qué contiene y agregarlo a su colección.
7. Usarla cómodamente con teclado, en pantalla chica y en pantalla grande.
8. Recargar sin perder nada.
