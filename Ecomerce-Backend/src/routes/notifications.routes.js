const router = require('express').Router();
const requireAuth = require('../middlewares/auth.middleware');
const requireRole = require('../middlewares/role.middleware');
const asyncHandler = require('../middlewares/async.middleware');
const notificationsController = require('../controllers/notifications.controller');

/**
 * @swagger
 * tags:
 *   name: Notificaciones
 *   description: Buzón interno de notificaciones de la plataforma
 */

/**
 * @swagger
 * /api/notifications:
 *   get:
 *     summary: Listar mis notificaciones
 *     tags: [Notificaciones]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Lista de notificaciones del usuario autenticado
 */
router.get('/', requireAuth, asyncHandler(notificationsController.listMyNotifications));

/**
 * @swagger
 * /api/notifications/unread-count:
 *   get:
 *     summary: Número de notificaciones no leídas
 *     tags: [Notificaciones]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: { unread: number }
 */
router.get('/unread-count', requireAuth, asyncHandler(notificationsController.getUnreadCount));

/**
 * @swagger
 * /api/notifications:
 *   post:
 *     summary: Enviar notificación a un usuario (moderador o admin)
 *     tags: [Notificaciones]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [recipient_id, subject, message]
 *             properties:
 *               recipient_id: { type: integer }
 *               subject: { type: string }
 *               message: { type: string }
 *     responses:
 *       201:
 *         description: Notificación creada
 *       400:
 *         description: Campos obligatorios
 *       404:
 *         description: Destinatario no encontrado
 */
router.post('/', requireAuth, requireRole('moderator', 'admin'), asyncHandler(notificationsController.sendNotification));

/**
 * @swagger
 * /api/notifications/{id}/read:
 *   patch:
 *     summary: Marcar notificación como leída
 *     tags: [Notificaciones]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200:
 *         description: Marcada como leída
 *       404:
 *         description: Notificación no encontrada
 */
router.patch('/:id/read', requireAuth, asyncHandler(notificationsController.markNotificationRead));

module.exports = router;