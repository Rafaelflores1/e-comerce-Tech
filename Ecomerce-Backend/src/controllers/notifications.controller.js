const NotificationModel = require('../models/notification.model');
const UserModel = require('../models/user.model');

async function listMyNotifications(req, res, next) {
  try {
    const notifications = await NotificationModel.findAllByRecipient(req.user.id);
    res.json(notifications);
  } catch (err) {
    next(err);
  }
}

async function getUnreadCount(req, res, next) {
  try {
    const unread = await NotificationModel.countUnread(req.user.id);
    res.json({ unread });
  } catch (err) {
    next(err);
  }
}

async function sendNotification(req, res, next) {
  try {
    const { recipient_id, subject, message } = req.body;
    const sender_id = req.user.id;

    if (!recipient_id || !subject?.trim() || !message?.trim()) {
      return res.status(400).json({ error: 'recipient_id, subject y message son obligatorios' });
    }

    const recipient = await UserModel.findById(recipient_id);
    if (!recipient) return res.status(404).json({ error: 'Destinatario no encontrado' });

    const id = await NotificationModel.create({
      recipient_id: Number(recipient_id),
      sender_id,
      subject: subject.trim(),
      message: message.trim(),
    });

    res.status(201).json({ id, recipient_id: Number(recipient_id), subject: subject.trim() });
  } catch (err) {
    next(err);
  }
}

async function markNotificationRead(req, res, next) {
  try {
    const updated = await NotificationModel.markAsRead(req.params.id, req.user.id);
    if (!updated) return res.status(404).json({ error: 'Notificación no encontrada' });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}

module.exports = { listMyNotifications, getUnreadCount, sendNotification, markNotificationRead };