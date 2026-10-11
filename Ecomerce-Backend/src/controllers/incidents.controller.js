const IncidentModel = require('../models/incident.model');
const ItemModel = require('../models/item.model');

async function listIncidents(req, res, next) {
  try {
    const { status } = req.query;
    const incidents = await IncidentModel.findAll({ status });
    res.json(incidents);
  } catch (err) {
    next(err);
  }
}

async function getIncident(req, res, next) {
  try {
    const incident = await IncidentModel.findById(req.params.id);
    if (!incident) return res.status(404).json({ error: 'Incidencia no encontrada' });
    res.json(incident);
  } catch (err) {
    next(err);
  }
}

async function createIncident(req, res, next) {
  try {
    const { item_id, subject, description } = req.body;
    const buyer_id = req.user.id;

    if (!item_id || !subject?.trim()) {
      return res.status(400).json({ error: 'item_id y subject son obligatorios' });
    }

    const item = await ItemModel.findById(item_id);
    if (!item) return res.status(404).json({ error: 'Artículo no encontrado' });
    if (item.user_id === buyer_id) {
      return res.status(400).json({ error: 'No puedes abrir una incidencia sobre tu propio artículo' });
    }

    const incidentId = await IncidentModel.create({
      item_id,
      buyer_id,
      seller_id: item.user_id,
      subject: subject.trim(),
      description,
    });

    res.status(201).json({ id: incidentId, item_id, status: 'open' });
  } catch (err) {
    next(err);
  }
}

async function resolveIncident(req, res, next) {
  try {
    const { id } = req.params;
    const { resolution_note } = req.body;
    const moderator_id = req.user.id;

    const incident = await IncidentModel.findById(id);
    if (!incident) return res.status(404).json({ error: 'Incidencia no encontrada' });
    if (incident.status === 'resolved') {
      return res.status(400).json({ error: 'Esta incidencia ya ha sido resuelta' });
    }

    await IncidentModel.resolve(id, { moderator_id, resolution_note, status: 'resolved' });
    res.json({ id: Number(id), status: 'resolved' });
  } catch (err) {
    next(err);
  }
}

async function updateIncidentStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['open', 'in_review'].includes(status)) {
      return res.status(400).json({ error: 'Estado no válido. Valores permitidos: open, in_review' });
    }

    const incident = await IncidentModel.findById(id);
    if (!incident) return res.status(404).json({ error: 'Incidencia no encontrada' });

    await IncidentModel.updateStatus(id, status);
    res.json({ id: Number(id), status });
  } catch (err) {
    next(err);
  }
}

module.exports = { listIncidents, getIncident, createIncident, resolveIncident, updateIncidentStatus };