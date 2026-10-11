const ReportModel = require('../models/report.model');
const ItemModel = require('../models/item.model');

async function listReports(req, res, next) {
  try {
    const { status } = req.query;
    const rows = await ReportModel.findAll({ status });

    // Mapeamos los resultados planos de SQL a objetos anidados para Angular
    const reports = rows.map(row => ({
      id: row.id,
      reason: row.reason,
      status: row.status,
      created_at: row.created_at,
      resolved_at: row.resolved_at,
      user_id: row.reporter_id,
      reporter_username: row.reporter_username,
      item_id: row.item_id,
      item: {
        title: row.item_title,
        price: row.item_price,
        image_url: row.item_image_url
      },
      seller: {
        username: row.seller_username
      },
      moderator: {
        id: row.moderator_id,
        username: row.moderator_username
      }
    }));

    res.json(reports);
  } catch (err) {
    next(err);
  }
}

async function getReport(req, res, next) {
  try {
    const report = await ReportModel.findById(req.params.id);
    if (!report) return res.status(404).json({ error: 'Reporte no encontrado' });
    res.json(report);
  } catch (err) {
    next(err);
  }
}

async function createReport(req, res, next) {
  try {
    const { item_id, reason } = req.body;
    const reporter_id = req.user.id;

    if (!item_id || !reason) {
      return res.status(400).json({ error: 'item_id y reason son obligatorios' });
    }

    const item = await ItemModel.findById(item_id);
    if (!item) return res.status(404).json({ error: 'Artículo no encontrado' });
    if (item.user_id === reporter_id) {
      return res.status(400).json({ error: 'No puedes reportar tu propio artículo' });
    }

    const alreadyReported = await ReportModel.existsByReporterAndItem(reporter_id, item_id);
    if (alreadyReported) {
      return res.status(409).json({ error: 'Ya tienes un reporte pendiente sobre este artículo' });
    }

    const reportId = await ReportModel.create({ item_id, reporter_id, reason });
    await ItemModel.updateStatus(item_id, 'under_review');

    res.status(201).json({ id: reportId, item_id, reason, status: 'pending' });
  } catch (err) {
    next(err);
  }
}

async function resolveReport(req, res, next) {
  try {
    const { id } = req.params;
    const { resolution, moderator_note } = req.body;
    const moderator_id = req.user.id;

    const validResolutions = ['resolved_active', 'resolved_removed'];
    if (!resolution || !validResolutions.includes(resolution)) {
      return res.status(400).json({ error: 'resolution no válido. Valores permitidos: resolved_active, resolved_removed' });
    }

    const report = await ReportModel.findById(id);
    if (!report) return res.status(404).json({ error: 'Reporte no encontrado' });
    if (report.status !== 'pending') {
      return res.status(400).json({ error: 'Este reporte ya ha sido resuelto' });
    }

    await ReportModel.resolve(id, { moderator_id, moderator_note, status: resolution });

    const newItemStatus = resolution === 'resolved_removed' ? 'removed' : 'published';
    await ItemModel.updateStatus(report.item_id, newItemStatus);

    res.json({ id: Number(id), status: resolution, item_status: newItemStatus });
  } catch (err) {
    next(err);
  }
}

module.exports = { listReports, getReport, createReport, resolveReport };