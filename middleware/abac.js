/**
 * Middleware ABAC - Attribute-Based Access Control
 * FASE 3: Mitigación estructural de la vulnerabilidad BOLA (API1:2023 OWASP)
 *
 * Fundamento teórico (Rodríguez & Martínez, 2024; NIST SP 800-162):
 *   El modelo ABAC evalúa dinámicamente atributos del sujeto y del objeto
 *   en tiempo de ejecución. La regla lógica formal aplicada es:
 *
 *     Autorizar ⟺ Atributo_sujeto(id_token) == Atributo_objeto(propietario_id)
 *                  O BIEN  Atributo_sujeto(rol) === 'admin'
 *
 * Principio Zero Trust aplicado:
 *   Nunca confiar, siempre verificar. Una autenticación válida (AuthN) NO
 *   implica autorización (AuthZ) sobre ningún objeto específico.
 *
 * Este middleware se activa o desactiva mediante la variable de entorno
 * BOLA_MITIGADO en el archivo .env, sin modificar el código fuente:
 *   BOLA_MITIGADO=false  → Fase 2 (vulnerable, para demostrar el ataque)
 *   BOLA_MITIGADO=true   → Fase 3 (mitigado, para demostrar la solución)
 */
const verificarPropietario = (req, res, next) => {
    const mitigado = process.env.BOLA_MITIGADO === 'true';

    if (!mitigado) {
        // FASE 2: BOLA activa — se omite la verificación de propiedad.
        // El servidor confía en que AuthN válida == AuthZ válida (fallo lógico).
        return next();
    }

    // FASE 3: ABAC activo — se valida la relación de propiedad.
    const idToken = req.usuario.id;           // Atributo del sujeto (del JWT)
    const idRecurso = parseInt(req.params.id); // Atributo del objeto (de la URL)
    const rolToken = req.usuario.rol;

    // Regla ABAC: el sujeto debe ser el propietario del recurso o ser admin
    if (idToken !== idRecurso && rolToken !== 'admin') {
        return res.status(403).json({
            error: 'Acceso prohibido',
            detalle: `El usuario autenticado (id=${idToken}) no es propietario del recurso solicitado (id=${idRecurso}).`,
            mitigacion: 'ABAC activo — Zero Trust aplicado'
        });
    }

    next();
};

module.exports = { verificarPropietario };
