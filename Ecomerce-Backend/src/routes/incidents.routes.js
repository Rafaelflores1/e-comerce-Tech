const router = require('express').Router();
const requireAuth = require('../middlewares/auth.middleware');
const requireRole = require('../middlewares/role.middleware');
const asyncHandler = require('../middlewares/async.middleware');
const incidentsController = require('../controllers/incidents.controller');

/**
 * @swagger
 * tags:
 *   name: Incidencias
 *   description: Disputas entre comprador y vendedor gestionadas por moderación
 */

/**
 * @swagger
 * /api/incidents:
 *   get:
 *     summary: Listado de incidencias (moderador o admin)
 *     tags: [Incidencias]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [open, in_review, resolved] }
 *         description: Filtrar por estado (por defecto abiertas y en revisión)
 *     responses:
 *       200:
 *         description: Lista de incidencias
 */
router.get('/', requireAuth, requireRole('moderator', 'admin'), asyncHandler(incidentsController.listIncidents));

/**
 * @swagger
 * /api/incidents/{id}:
 *   get:
 *     summary: Detalle de una incidencia (moderador o admin)
 *     tags: [Incidencias]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200:
 *         description: Detalle de la incidencia
 *       404:
 *         description: Incidencia no encontrada
 */
router.get('/:id', requireAuth, requireRole('moderator', 'admin'), asyncHandler(incidentsController.getIncident));

/**
 * @swagger
 * /api/incidents:
 *   post:
 *     summary: Abrir una incidencia sobre un artículo (cualquier usuario)
 *     tags: [Incidencias]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [item_id, subject]
 *             properties:
 *               item_id: { type: integer }
 *               subject: { type: string }
 *               description: { type: string }
 *     responses:
 *       201:
 *         description: Incidencia creada
 *       400:
 *         description: Campo inválido
 *       404:
 *         description: Artículo no encontrado
 */
router.post('/', requireAuth, asyncHandler(incidentsController.createIncident));

/**
 * @swagger
 * /api/incidents/{id}/status:
 *   patch:
 *     summary: Cambiar estado de una incidencia (moderador o admin)
 *     tags: [Incidencias]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [status]
 *             properties:
 *               status: { type: string, enum: [open, in_review] }
 *     responses:
 *       200:
 *         description: Estado actualizado
 */
router.patch('/:id/status', requireAuth, requireRole('moderator', 'admin'), asyncHandler(incidentsController.updateIncidentStatus));

/**
 * @swagger
 * /api/incidents/{id}/resolve:
 *   patch:
 *     summary: Resolver una incidencia (moderador o admin)
 *     tags: [Incidencias]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               resolution_note: { type: string }
 *     responses:
 *       200:
 *         description: Incidencia resuelta
 *       400:
 *         description: Ya resuelta o estado inválido
 */
router.patch('/:id/resolve', requireAuth, requireRole('moderator', 'admin'), asyncHandler(incidentsController.resolveIncident));

module.exports = router;