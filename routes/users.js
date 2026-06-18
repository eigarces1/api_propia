const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const { verificarToken } = require('../middleware/auth');
const { verificarPropietario } = require('../middleware/abac');

const router = express.Router();

/**
 * POST /api/v1/users/register
 * Registro de nuevo usuario. No requiere autenticación.
 */
router.post('/register', (req, res) => {
    const { nombre, email, password, rol } = req.body;

    if (!nombre || !email || !password) {
        return res.status(400).json({ error: 'nombre, email y password son requeridos' });
    }

    const rolFinal = rol === 'admin' ? 'admin' : 'user';
    const hash = bcrypt.hashSync(password, 10);

    db.run(
        `INSERT INTO usuarios (nombre, email, password, rol) VALUES (?, ?, ?, ?)`,
        [nombre, email, hash, rolFinal],
        function (err) {
            if (err) {
                if (err.message.includes('UNIQUE constraint failed')) {
                    return res.status(409).json({ error: 'El email ya está registrado' });
                }
                return res.status(500).json({ error: 'Error al registrar usuario', detalle: err.message });
            }
            return res.status(201).json({
                mensaje: 'Usuario registrado exitosamente',
                usuario: { id: this.lastID, nombre, email, rol: rolFinal }
            });
        }
    );
});

/**
 * POST /api/v1/users/login
 * Autenticación. Devuelve un JWT si las credenciales son válidas.
 */
router.post('/login', (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ error: 'email y password son requeridos' });
    }

    db.get(`SELECT * FROM usuarios WHERE email = ?`, [email], (err, usuario) => {
        if (err) return res.status(500).json({ error: 'Error interno', detalle: err.message });

        if (!usuario || !bcrypt.compareSync(password, usuario.password)) {
            return res.status(401).json({ error: 'Credenciales inválidas' });
        }

        const payload = { id: usuario.id, email: usuario.email, rol: usuario.rol };
        const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '2h' });

        return res.json({
            mensaje: 'Login exitoso',
            token,
            usuario: { id: usuario.id, nombre: usuario.nombre, email: usuario.email, rol: usuario.rol }
        });
    });
});

/**
 * GET /api/v1/users
 * Lista todos los usuarios. Requiere autenticación (cualquier rol).
 */
router.get('/', verificarToken, (req, res) => {
    db.all(`SELECT id, nombre, email, rol FROM usuarios`, [], (err, filas) => {
        if (err) return res.status(500).json({ error: 'Error al obtener usuarios', detalle: err.message });
        return res.json({ usuarios: filas });
    });
});

/**
 * GET /api/v1/users/:id
 * Obtiene el perfil de un usuario por ID.
 *
 * Cadena de middlewares:
 *   1. verificarToken   → AuthN: valida que el JWT sea auténtico (siempre activo)
 *   2. verificarPropietario → AuthZ ABAC: valida propiedad del objeto
 *        BOLA_MITIGADO=false → se omite la verificación (BOLA activa, Fase 2)
 *        BOLA_MITIGADO=true  → se bloquea si token.id !== params.id (Fase 3)
 */
router.get('/:id', verificarToken, verificarPropietario, (req, res) => {
    const { id } = req.params;
    db.get(`SELECT id, nombre, email, rol FROM usuarios WHERE id = ?`, [id], (err, usuario) => {
        if (err) return res.status(500).json({ error: 'Error al obtener usuario', detalle: err.message });
        if (!usuario) return res.status(404).json({ error: 'Usuario no encontrado' });
        return res.json({ usuario });
    });
});

/**
 * PUT /api/v1/users/:id
 * Actualiza los datos de un usuario.
 * Misma cadena de middlewares que GET /:id.
 */
router.put('/:id', verificarToken, verificarPropietario, (req, res) => {
    const { id } = req.params;
    const { nombre, email } = req.body;

    if (!nombre && !email) {
        return res.status(400).json({ error: 'Debes proporcionar al menos nombre o email para actualizar' });
    }

    db.get(`SELECT * FROM usuarios WHERE id = ?`, [id], (err, usuario) => {
        if (err) return res.status(500).json({ error: 'Error interno', detalle: err.message });
        if (!usuario) return res.status(404).json({ error: 'Usuario no encontrado' });

        const nuevoNombre = nombre || usuario.nombre;
        const nuevoEmail = email || usuario.email;

        db.run(
            `UPDATE usuarios SET nombre = ?, email = ? WHERE id = ?`,
            [nuevoNombre, nuevoEmail, id],
            function (err) {
                if (err) return res.status(500).json({ error: 'Error al actualizar', detalle: err.message });
                return res.json({
                    mensaje: 'Usuario actualizado',
                    usuario: { id: parseInt(id), nombre: nuevoNombre, email: nuevoEmail, rol: usuario.rol }
                });
            }
        );
    });
});

/**
 * DELETE /api/v1/users/:id
 * Elimina un usuario.
 * Misma cadena de middlewares que GET /:id.
 */
router.delete('/:id', verificarToken, verificarPropietario, (req, res) => {
    const { id } = req.params;
    db.run(`DELETE FROM usuarios WHERE id = ?`, [id], function (err) {
        if (err) return res.status(500).json({ error: 'Error al eliminar', detalle: err.message });
        if (this.changes === 0) return res.status(404).json({ error: 'Usuario no encontrado' });
        return res.json({ mensaje: `Usuario con id ${id} eliminado correctamente` });
    });
});

module.exports = router;
