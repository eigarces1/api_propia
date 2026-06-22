# API_PROPIA — REST API con Vulnerabilidad BOLA y Mitigación ABAC

> Proyecto de Maestría en Ciberseguridad  
> **Tema:** Evaluación y Mitigación de la Vulnerabilidad Broken Object Level Authorization (BOLA) en APIs REST mediante el uso de VAmPI, OWASP crAPI y una API Propia  
>
> **Autores:**
> - Elian Israel Garcés Aguila
> - Edgar Paúl Ramón Pillajo
> - Anderson Joel Muñoz Sarmiento
> - Freddy Isaac Mora Oñate

---

## ¿Qué es este proyecto?

`API_PROPIA` es una API REST de gestión de usuarios construida en **Node.js + Express.js** como espécimen de control de **caja blanca** para el estudio de la vulnerabilidad **BOLA (API1:2023 — OWASP)**.

El sistema opera en **dos modos** controlados por una única variable de entorno, sin modificar el código:

| Variable `.env`       | Modo activo                              | Descripción                                      |
|-----------------------|------------------------------------------|--------------------------------------------------|
| `BOLA_MITIGADO=false` | **Fase 2 — API Vulnerable**              | BOLA activa: cualquier usuario autenticado puede acceder a recursos ajenos |
| `BOLA_MITIGADO=true`  | **Fase 3 — API Mitigada (ABAC activo)**  | Middleware ABAC bloquea accesos no autorizados con 403 Forbidden |

---

## Stack tecnológico

| Componente       | Tecnología              | Versión  |
|------------------|-------------------------|----------|
| Runtime          | Node.js                 | v18+     |
| Framework web    | Express.js              | ^5.2.1   |
| Base de datos    | SQLite3 (embebida)      | ^6.0.1   |
| Autenticación    | JSON Web Tokens (JWT)   | ^9.0.3   |
| Hash contraseñas | bcryptjs                | ^3.0.3   |
| Variables env    | dotenv                  | ^17.4.2  |
| Desarrollo       | nodemon                 | ^3.1.14  |

---

## Estructura del proyecto

```
api_propia/
├── index.js              # Punto de entrada — servidor Express
├── db.js                 # Conexión SQLite + creación de tabla usuarios
├── .env                  # Variables de entorno (no se sube a git)
├── .env.example          # Plantilla de variables de entorno
├── package.json
├── middleware/
│   ├── auth.js           # Middleware AuthN — verifica JWT (siempre activo)
│   └── abac.js           # Middleware AuthZ ABAC — verifica propiedad (condicional)
└── routes/
    └── users.js          # Endpoints CRUD de usuarios
```

### Flujo de middlewares en endpoints con `:id`

```
Petición HTTP
    │
    ▼
[ auth.js ]   →  Verifica firma del JWT. Si falla → 401 Unauthorized
    │              Si pasa: adjunta req.usuario = { id, email, rol }
    ▼
[ abac.js ]   →  BOLA_MITIGADO=false → pasa sin verificar (BOLA activa)
    │              BOLA_MITIGADO=true  → compara token.id con params.id
    │              Si no coinciden → 403 Forbidden
    ▼
[ Controlador ] → Consulta SQLite y responde JSON
```

---

## Requisitos previos

- [Node.js](https://nodejs.org/) **v18 o superior**
- **npm** (incluido con Node.js)
- **Git**

Verifica tu instalación:
```bash
node --version
npm --version
```

---

## Instalación y despliegue desde cero

### 1. Clonar el repositorio

```bash
git clone https://github.com/eigarces1/api_propia.git
cd api_propia
```

### 2. Instalar dependencias

```bash
npm install
```

### 3. Crear el archivo de variables de entorno

El archivo `.env` no está en el repositorio (está en `.gitignore`). Debes crearlo manualmente en la raíz del proyecto:

```bash
# En Windows (PowerShell)
copy .env.example .env

# En Mac/Linux
cp .env.example .env
```

El contenido del `.env` debe ser:

```env
PORT=3000
JWT_SECRET=mi_secreto_super_seguro_para_jwt_api_propia

# CONTROL DE FASE:
#   false → Fase 2: API vulnerable (BOLA activa)
#   true  → Fase 3: API mitigada  (ABAC activado)
BOLA_MITIGADO=false
```

> ⚠️ **Importante:** Cambia `JWT_SECRET` por una cadena larga y aleatoria en cualquier entorno que no sea de prueba local.

### 4. Iniciar el servidor

**Modo desarrollo** (con recarga automática al guardar cambios):
```bash
npm run dev
```

**Modo directo:**
```bash
node index.js
```

El servidor estará disponible en: **http://localhost:3000**

Al arrancar verás en consola:
```
[API_PROPIA] Servidor en http://localhost:3000
[API_PROPIA] Modo: FASE 2 — BOLA VULNERABLE (sin mitigación)
```

### 5. Verificar que funciona

```bash
curl http://localhost:3000/api/v1/ping
```

Respuesta esperada:
```json
{
  "mensaje": "API_PROPIA funcionando",
  "version": "v1",
  "modo": "FASE 2 — BOLA VULNERABLE (sin mitigación)",
  "timestamp": "..."
}
```

---

## Endpoints disponibles

URL base: `http://localhost:3000/api/v1`

| Método   | Ruta                | Auth requerida | Descripción                              |
|----------|---------------------|----------------|------------------------------------------|
| `GET`    | `/ping`             | No             | Health check — muestra el modo activo    |
| `POST`   | `/users/register`   | No             | Registro de nuevo usuario                |
| `POST`   | `/users/login`      | No             | Login — devuelve token JWT               |
| `GET`    | `/users`            | JWT            | Lista todos los usuarios                 |
| `GET`    | `/users/:id`        | JWT ⚠          | Ver perfil por ID                        |
| `PUT`    | `/users/:id`        | JWT ⚠          | Actualizar nombre o email                |
| `DELETE` | `/users/:id`        | JWT ⚠          | Eliminar usuario                         |

> ⚠️ Los endpoints con `:id` son vulnerables a BOLA en Fase 2, y están protegidos por ABAC en Fase 3.

### Ejemplos de uso

**Registrar usuario:**
```json
POST /api/v1/users/register
Content-Type: application/json

{
  "nombre": "Juan Pérez",
  "email": "juan@ejemplo.com",
  "password": "MiPassword123",
  "rol": "user"
}
```

**Login:**
```json
POST /api/v1/users/login
Content-Type: application/json

{
  "email": "juan@ejemplo.com",
  "password": "MiPassword123"
}
```

**Acceder a un recurso protegido:**
```
GET /api/v1/users/1
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

---

## Modelo de datos

Tabla `usuarios` — almacenada en `database.sqlite` (se crea automáticamente al iniciar):

| Campo      | Tipo    | Restricción        | Descripción                                  |
|------------|---------|--------------------|----------------------------------------------|
| `id`       | INTEGER | PK, AUTOINCREMENT  | Identificador único — atributo ABAC del objeto |
| `nombre`   | TEXT    | NOT NULL           | Nombre completo                              |
| `email`    | TEXT    | UNIQUE, NOT NULL   | Correo electrónico — credencial de acceso    |
| `password` | TEXT    | NOT NULL           | Hash bcrypt (10 rondas) — nunca texto plano  |
| `rol`      | TEXT    | NOT NULL           | `'user'` (default) o `'admin'`               |

---

## Cómo funciona la vulnerabilidad BOLA

**BOLA (Broken Object Level Authorization)** — OWASP API1:2023 / CWE-639

La vulnerabilidad ocurre cuando el servidor solo valida que el token JWT sea auténtico **(AuthN ✓)** pero **no verifica** si el usuario autenticado es el propietario del recurso solicitado **(AuthZ ✗)**.

### Flujo del ataque (Fase 2 — `BOLA_MITIGADO=false`)

```
1. Usuario A (id=1) se registra y hace login → obtiene TokenA
2. Usuario B (id=2) se registra y hace login → obtiene TokenB
3. Usuario B envía:  GET /api/v1/users/1  con  Authorization: Bearer TokenB
4. auth.js verifica que TokenB es auténtico        → PASA ✓  (AuthN válida)
5. abac.js detecta BOLA_MITIGADO=false             → PASA sin verificar ✓
6. Servidor devuelve datos privados de Usuario A   → BOLA EXPLOTADA ⚠
```

### Flujo con mitigación ABAC (Fase 3 — `BOLA_MITIGADO=true`)

```
1-4. Igual que arriba.
5. abac.js verifica: TokenB.id(2) ≠ params.id(1)  → BLOQUEA ✓
6. Servidor devuelve 403 Forbidden                 → BOLA MITIGADA ✓
```

**Regla ABAC implementada:**
```
Autorizar  ⟺  token.id === params.id   O BIEN   token.rol === 'admin'
```

---

## Demostración con Postman

### Fase 2 — Demostrar el ataque BOLA

1. `POST /users/register` → registrar **usuario víctima** (quedará con id=1)
2. `POST /users/register` → registrar **usuario atacante** (quedará con id=2)
3. `POST /users/login` → login como **atacante** → copiar el token
4. `GET /users/1` con el token del atacante → **200 OK** con datos de la víctima ⚠
5. `PUT /users/1` con el token del atacante → **200 OK** modifica datos de la víctima ⚠

### Fase 3 — Demostrar la mitigación

1. Editar `.env`: cambiar `BOLA_MITIGADO=true`
2. Reiniciar el servidor: `npm run dev`
3. `GET /users/1` con el token del atacante → **403 Forbidden** ✓
4. `PUT /users/1` con el token del atacante → **403 Forbidden** ✓
5. `GET /users/2` con el token del atacante → **200 OK** (acceso a su propio recurso ✓)

---

## Cambiar entre fases

Sin tocar ningún archivo `.js`, solo edita `.env` y reinicia:

```env
BOLA_MITIGADO=false   # Fase 2: BOLA activa (para demostrar el ataque)
BOLA_MITIGADO=true    # Fase 3: ABAC activo (para demostrar la mitigación)
```

---

## Contexto académico

Este proyecto es el **espécimen de software propio** descrito en el trabajo de titulación de Maestría en Ciberseguridad. Su objetivo es demostrar empíricamente que:

1. Una API puede estar **correctamente autenticada** y aun así ser **vulnerable a BOLA** si omite la autorización a nivel de objeto.
2. La implementación de un **middleware ABAC** en la capa de aplicación (no en el API Gateway) es la contramedida estructural efectiva.
3. El mismo código base puede usarse para demostrar **ambos escenarios** (vulnerable y mitigado) simplemente alternando `BOLA_MITIGADO` en el archivo `.env`.

---

## Licencia

ISC
