# Documento de Decisiones de Diseño
**Proyecto Final - Corte 3 BDA**
**Matrícula:** 243770

## ¿Cómo levantar el proyecto?
El sistema incluye la configuración completa de infraestructuras por lo que para iniciar la UI, el Backend, PostgreSQL y Redis, basta con correr en la raíz del proyecto:
```bash
docker-compose up --build -d
```
Automáticamente los puertos `3000` (Frontend), `3001` (Backend API), `5432` (PostgreSQL) y `6379` (Redis) estarán vivos. Las bases de datos se auto-poblarán con el archivo `schema_corte3.sql`.

---

Este documento contiene las respuestas a las seis preguntas sobre el diseño de seguridad, RLS, y hardening del sistema.

### 1. ¿Qué política RLS aplicaste a la tabla mascotas? Pega la cláusula exacta y explica con tus palabras qué hace.
```sql
CREATE POLICY pol_mascotas_veterinario
    ON mascotas FOR ALL TO veterinario
    USING (
        EXISTS (
            SELECT 1 FROM vet_atiende_mascota vam
            WHERE vam.mascota_id = mascotas.id
              AND vam.vet_id     = current_setting('app.current_vet_id', true)::INT
              AND vam.activa     = true
        )
    );
```
**Respuesta:** Utilicé una subconsulta sobre la tabla `vet_atiende_mascota` validando que exista un registro donde el `vet_id` coincida con la variable de sesión `app.current_vet_id`. Esto garantiza que los veterinarios solo puedan ver o modificar los registros de mascotas que tienen formalmente asignadas como pacientes activos.

### 2. Cualquiera que sea la estrategia que elegiste para identificar al veterinario actual en RLS, tiene un vector de ataque posible. ¿Cuál es? ¿Tu sistema lo previene? ¿Cómo?
**Respuesta:** La estrategia basada en variables de sesión (`SET LOCAL app.current_vet_id`) es vulnerable si la aplicación permite inyectar o sobreescribir este parámetro durante la misma transacción. Mi sistema lo previene asegurando que la conexión y el `SET LOCAL` solo suceden *dentro del backend en Node.js* usando una función `withRoleContext` que aisla la conexión y usa transacciones, de modo que el bloque SQL que se ejecuta es controlado íntegramente por el código, e impide que cualquier Input enriquezca el search_path.

### 3. Si usas SECURITY DEFINER en algún procedure, ¿qué medida específica tomaste para prevenir la escalada de privilegios que ese modo habilita? Si no lo usas, justifica por qué no era necesario.
**Respuesta:** No utilicé `SECURITY DEFINER` en mis procedures, sino `SECURITY INVOKER`. Esto se debe a que la escalada temporal de privilegios no era necesaria; diseñé los esquemas de modo que cada rol (veterinario o recepción) tenga únicamente los `GRANTS` suficientes para ejecutar las vistas u operaciones que realmente necesitan, cumpliendo el principio del mínimo privilegio.

### 4. ¿Qué TTL le pusiste al caché Redis y por qué ese valor específico? ¿Qué pasaría si fuera demasiado bajo? ¿Demasiado alto?
**Respuesta:** Asigné un TTL de 300 segundos (5 minutos) en `Redis`. Un valor demasiado bajo (ej. 5 segundos) saturaría la base de datos perdiendo el beneficio de la caché de memoria si el listado se consulta frecuentemente por cada recepcionista. Un valor demasiado alto (ej. 24 horas) mostraría mascotas como pendientes aunque ya hubieran sido vacunadas ese mismo día, rompiendo la consistencia de los datos en la clínica.

### 5. Tu frontend manda input del usuario al backend. Elige un endpoint crítico y pega la línea exacta donde el backend maneja ese input antes de enviarlo a la base de datos. Explica qué protege esa línea y de qué. Indica archivo y número de línea.
Endpoint crítico: `/api/mascotas` en `api/src/routes/mascotas.ts` (línea 22-26).
```ts
const result = await client.query(
    `SELECT ... FROM mascotas m ... WHERE m.nombre ILIKE $1`,
    [`%${q.trim()}%`]
);
```
**Respuesta:** Esta línea usa *consultas parametrizadas* (enviando la variable en el array `$1`), separando lógicamente la consulta de los datos proporcionados por el frontend. Nos protege de la inyección SQL (ej. `' OR 1=1 --`), dado que el driver `pg` tratará estrictamente el input como una cadena literal y no como comandos ejecutables.

### 6. Si revocas todos los permisos del rol de veterinario excepto SELECT en mascotas, ¿qué deja de funcionar en tu sistema? Lista tres operaciones que se romperían.
**Respuesta:** 
1. Los veterinarios no podrían consultar la información de contacto de los dueños (requiere `SELECT` en `duenos`).
2. No podrían buscar sus propias vacunas pendientes ni consultar inventario (requiere acceso a `vacunas_aplicadas` e `inventario_vacunas`).
3. No podrían agendar nuevas citas para los pacientes en atención (`INSERT` en `citas`).
