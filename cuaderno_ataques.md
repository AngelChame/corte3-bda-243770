# Cuaderno de Ataques
**Proyecto: Sistema Clínico Veterinario (Corte 3)**

Este documento fundamenta las pruebas de seguridad empleadas en la clínica veterinaria para evidenciar la resiliencia contra inyección SQL, las capas de filtrado RLS, y el funcionamiento de la caché.

## Sección 1: Tres ataques de SQL Injection que fallan

La inyección probada ocurre sobre la **Pantalla "Directorio de Mascotas"** ubicada en la ruta `/dashboard/mascotas`.

### 1er Ataque: Evasión Lógica (Quote-Escape Clásico)
**Input provisto:** `x' OR '1'='1`
**Resultado en Interfaz:** Muestra un panel de "No se encontraron mascotas".
**Motivo:** El backend (línea 22, `mascotas.ts`) parametriza los valores. Al ser una consulta `ILIKE`, Postgres trata la comilla simple inyectada como un elemento de String de búsqueda a encontrar literalmente en los nombres.
**Línea defiende:** `api/src/routes/mascotas.ts` Línea 27: `['%${q.trim()}%']`

### 2do Ataque: Manipulación por Unión (Union-Based)
**Input provisto:** `' UNION SELECT null, id, password, null, null FROM pg_shadow --`
**Resultado en Interfaz:** Falla silente o lista vacía. No expone los metadatos de postgres.
**Motivo:** Igual que el caso anterior, la consulta se encuentra blindada por `$1` en la API. Si inserto comandos adicionales, Postgres los toma como cadena de texto del WHERE y no como fragmentos del árbol de sintaxis SQL.
**Línea defiende:** `api/src/routes/mascotas.ts` Líneas 25-27, al vincular `$1` que limpia de manera nativa los intentos UNION.

### 3er Ataque: Intento de Apilado de Consultas (Stacked Query)
**Input provisto:** `'; DROP TABLE mascotas; --`
**Resultado en Interfaz:** Lista de mascotas vacía.
**Motivo:** El ataque de queries agrupadas (una detrás de la otra usando punto y coma) falla debido a parámetros ligados mediante el driver nativo de Postgres para `client.query`. Un cliente `pg` no ejecutará comandos adicionales inyectados en los bounds del parámetro `$1`.
**Línea defiende:** `api/src/routes/mascotas.ts` Línea 21, `await client.query("...", [parametros])`.

---

## Sección 2: Demostración de RLS en Acción

Para probar esto me autentiqué de forma independiente en la app bajo la selección de Roles al inicio.

**Prueba 1: Login bajo el Dr. Fernando López (vet_id = 1)**
- Al acceder al apartado "Búsqueda de mascotas", ingresando vacío el input.
- Resultado: El frontend sólo me listó a **Firulais, Toby y Max**.
- Justificación RLS: La directiva `USING (EXISTS... vam.vet_id = current_setting('app.current_vet_id'))` interceptó que mi ID en tránsito era '1' y filtró automáticamente para no mostrar las otras mascotas.

**Prueba 2: Login bajo la Dra. Sofía García (vet_id = 2)**
- Al acceder nuevamente al "Búsqueda de Mascotas" en el frontend vacío.
- Resultado: Me listó únicamente a **Misifú, Luna y Dante**. El resto fue omitido.
- La política `pol_mascotas_veterinario` se aplicó en tiempo real desde la Base de Datos impidiendo derrames horizontales al rol de igual privilegio.

---

## Sección 3: Demostración de caché Redis funcionando

Probado vía la pantalla **Vacunación Pendiente** (`/dashboard/vacunacion`).

- **Query Inicial:** Al entrar a la sección, la UI indica en pantalla con color amarillo y logo: `🔴 CACHE MISS (PostgreSQL)`. Demoró `~15ms`. Aquí se ejecutó el query real al View.
- **Reload Posterior (Caché):** Al dar click en "Actualizar y Medir", el sistema inmediatamente retornó con distintivo verde intenso: `🟢 CACHE HIT (Redis)`. El tiempo de respuesta es visible a `< 2ms`.
- **Qué Key/TTL:** Se usó la key prefijada `vacunacion:pendiente:all`. Usamos un TTL de 300 segundos, puesto que las mascotas que les corresponde una vacuna ese día no representan mutaciones agresivas en un período de 5 minutos, y esto aliviana inmensamente el read-load para el personal de Recepción matutino.
- **Invalidación:** Si hubiésemos hecho un `POST` de aplicación al API referenciado, el sistema mandaría un comando `client.del(KEYS.vacunacionPendiente)`, forzando la repetición del paso 1 en la próxima lectura.
