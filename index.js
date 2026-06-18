require('dotenv').config();
const express = require('express');
const db = require('./db');
const usersRouter = require('./routes/users');

const app = express();
app.use(express.json());

app.get('/api/v1/ping', (req, res) => {
    const modo = process.env.BOLA_MITIGADO === 'true' ? 'Fase 3 - ABAC activo (mitigado)' : 'Fase 2 - BOLA activa (vulnerable)';
    res.json({ mensaje: 'API_PROPIA funcionando', version: 'v1', modo, timestamp: new Date().toISOString() });
});

app.use('/api/v1/users', usersRouter);

app.use((req, res) => {
    res.status(404).json({ error: 'Ruta no encontrada' });
});

const PORT = process.env.PORT || 3000;
const modo = process.env.BOLA_MITIGADO === 'true'
    ? 'FASE 3 — ABAC ACTIVO (mitigado)'
    : 'FASE 2 — BOLA VULNERABLE (sin mitigación)';

app.listen(PORT, () => {
    console.log(`[API_PROPIA] Servidor en http://localhost:${PORT}`);
    console.log(`[API_PROPIA] Modo: ${modo}`);
    console.log(`[API_PROPIA] Para cambiar de modo edita BOLA_MITIGADO en .env`);
});
