const jwt = require('jsonwebtoken');

/**
 * Middleware de Autenticación (AuthN) - VULNERABILIDAD BOLA INTENCIONAL
 *
 * FASE 2 del proyecto: Este middleware SOLO valida que el token JWT exista y
 * tenga una firma criptográfica válida (autenticación). NO verifica si el usuario
 * autenticado es el propietario del recurso solicitado (autorización).
 *
 * VECTOR DE ATAQUE BOLA (API1:2023 OWASP):
 *   Un usuario con token válido puede acceder a /api/v1/users/2 aunque su
 *   propio id sea 1, porque el servidor solo comprueba que el token sea válido,
 *   nunca que req.params.id === token.id.
 *
 * MITIGACIÓN (Fase 3 - ABAC):
 *   Agregar la verificación: token.id == req.params.id || token.rol === 'admin'
 */
const verificarToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
            error: 'Acceso denegado',
            detalle: 'Se requiere token de autenticación en el header Authorization: Bearer <token>'
        });
    }

    const token = authHeader.split(' ')[1];

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        // Solo almacenamos la identidad del token; NO se valida contra el recurso
        req.usuario = decoded;
        next();
    } catch (err) {
        return res.status(401).json({
            error: 'Token inválido o expirado',
            detalle: err.message
        });
    }
};

module.exports = { verificarToken };
