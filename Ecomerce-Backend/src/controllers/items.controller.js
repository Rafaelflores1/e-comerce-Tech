const ItemModel = require("../models/item.model");
const Photo = require("../models/photo.model");
const { removePhotoFile } = require("../utils/photo-file.util");
const pool = require("../config/db")

// Normaliza un valor de coordenada que puede venir como string/array desde FormData.
const toCoord = (value) => {
  const v = Array.isArray(value) ? value[0] : value;
  if (v === undefined || v === null || v === '') return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
};

// Público: todos los artículos publicados con filtros opcionales por query string
async function getItems(req, res, next) {
  try {
    // 1. Extraemos los nombres EXACTOS que envía tu Angular, añadiendo paginación
    const {
      category_id,
      brand_id,
      min_price,
      max_price,
      item_condition,
      status,
      search,
      location,
      page,
      per_page,
    } = req.query;

    const pageNum = Math.max(Number(page) || 1, 1);
    const perPageNum = Math.min(Number(per_page) || 6, 50);

    // 2. Se los pasamos al modelo
    const data = await ItemModel.findAll({
      category_id,
      brand_id,
      min_price,
      max_price,
      item_condition,
      status,
      search,
      location,
      page: pageNum,
      per_page: perPageNum,
    });

    // 3. Calculamos el total de páginas
    const total_pages = Math.ceil(data.total / data.per_page) || 1;

    // 4. Devolvemos el formato exacto que espera Angular
    res.json({
      results: data.results,
      total: data.total,
      page: data.page,
      total_pages: total_pages,
    });
  } catch (error) {
    console.error("Error en getItems:", error);
    res.status(500).json({ error: "Error al obtener los artículos" });
  }
}

// Público: detalle completo de un artículo incluyendo sus fotos
async function getItem(req, res, next) {
  const item = await ItemModel.findById(req.params.id);
  if (!item) return res.status(404).json({ error: "Artículo no encontrado" });
  res.json(item);
}

// Público: todos los artículos de un usuario concreto (solo publicados salvo dueño/admin)
async function getUserItems(req, res, next) {
  const userId = Number(req.params.id);
  const isOwner = req.user && req.user.id === userId;
  const isAdmin = req.user && req.user.role === 'admin';
  const items = await ItemModel.findAll({
    userId,
    status: (isOwner || isAdmin) ? undefined : 'published',
    per_page: null,
  });
  res.json(items);
}

async function createItem(req, res, next) {
  try {
    // 1. Extraer los campos asegurando que si vienen como array por FormData, cojan el primer valor
    const rawCategoryId = Array.isArray(req.body.category_id) ? req.body.category_id[0] : req.body.category_id;
    const rawBrandId = Array.isArray(req.body.brand_id) ? req.body.brand_id[0] : req.body.brand_id;
    const rawPrice = Array.isArray(req.body.price) ? req.body.price[0] : req.body.price;

    const {
      title,
      model,
      description,
      specs,
      item_condition,
      status,
      location,
    } = req.body;

    if (!rawCategoryId || !title || !rawPrice || !item_condition) {
      return res.status(400).json({
        error: "category_id, title, price e item_condition son obligatorios",
      });
    }

    // 2. Convertir los IDs y precios a números limpios
    const category_id = Number(rawCategoryId);
    const brand_id = rawBrandId ? Number(rawBrandId) : null;
    const price = Number(rawPrice);
    const latitude = toCoord(req.body.latitude) ?? null;
    const longitude = toCoord(req.body.longitude) ?? null;

    // 3. Verificar que las FK existen antes de insertar
    const categoryOk = await ItemModel.categoryExists(category_id);
    if (!categoryOk) {
      return res.status(400).json({ error: "La categoría indicada no existe" });
    }

    if (brand_id) {
      const brandOk = await ItemModel.brandExists(brand_id);
      if (!brandOk) {
        return res.status(400).json({ error: "La marca indicada no existe" });
      }
    }

    // 4. Crear el registro del artículo en la base de datos (sin cover_photo)
    const id = await ItemModel.create({
      user_id: req.user.id, // propietario = usuario autenticado
      category_id,
      brand_id,
      title,
      model,
      description,
      specs: typeof specs === 'string' ? JSON.parse(specs) : specs,
      price,
      item_condition,
      status: status || 'published',
      location,
      latitude,
      longitude,
    });

    // 5. Si Multer procesó archivos, guárdalos en la tabla item_photos
    if (req.files && req.files.length > 0) {
      for (let i = 0; i < req.files.length; i++) {
        const file = req.files[i];
        await pool.query(
          `INSERT INTO item_photos (item_id, url, sort_order) VALUES (?, ?, ?)`,
          [id, file.filename, i]
        );
      }
    }

    return res.status(201).json({ id });
  } catch (error) {
    next(error);
  }
}

async function updateItem(req, res, next) {
  const item = await ItemModel.findById(req.params.id);
  if (!item) return res.status(404).json({ error: "Artículo no encontrado" });

  // Solo el propietario o un admin pueden editar
  if (item.user_id !== req.user.id && req.user.role !== "admin") {
    const err = new Error("No tienes permiso para editar este artículo");
    err.status = 403;
    return next(err);
  }

  const {
    category_id,
    brand_id,
    title,
    model,
    description,
    specs,
    price,
    item_condition,
    status,
  } = req.body;

  // Se conservan los valores actuales si el cliente no los envía (updates parciales)
  const location = req.body.location ?? item.location;
  const latitude = toCoord(req.body.latitude) ?? item.latitude;
  const longitude = toCoord(req.body.longitude) ?? item.longitude;

  if (!category_id || !title || !price || !item_condition) {
    return res
      .status(400)
      .json({
        error: "category_id, title, price e item_condition son obligatorios",
      });
  }

  const categoryOk = await ItemModel.categoryExists(category_id);
  if (!categoryOk)
    return res.status(400).json({ error: "La categoría indicada no existe" });

  if (brand_id) {
    const brandOk = await ItemModel.brandExists(brand_id);
    if (!brandOk)
      return res.status(400).json({ error: "La marca indicada no existe" });
  }

  await ItemModel.update(req.params.id, {
    category_id,
    brand_id,
    title,
    model,
    description,
    specs,
    price,
    item_condition,
    status,
    location,
    latitude,
    longitude,
  });

  // Gestión de fotos: si el cliente envía 'keep_photo_ids', se eliminan las que
  // no estén en la lista; después se añaden los archivos nuevos que hayan subido.
  const existingPhotos = await Photo.findByItemId(req.params.id);
  let keepSet = null;
  if (req.body.keep_photo_ids !== undefined) {
    let keepIds = [];
    try {
      keepIds = JSON.parse(req.body.keep_photo_ids);
    } catch {
      keepIds = [];
    }
    if (!Array.isArray(keepIds)) keepIds = [];
    keepSet = new Set(keepIds.map(Number));

    for (const photo of existingPhotos) {
      if (!keepSet.has(photo.id)) {
        removePhotoFile(photo.url);
        await Photo.delete(photo.id);
      }
    }
  }

  if (req.files && req.files.length > 0) {
    const kept = keepSet
      ? existingPhotos.filter((p) => keepSet.has(p.id)).sort((a, b) => a.sort_order - b.sort_order)
      : existingPhotos;

    // Reindexamos las conservadas para que el orden sea continuo
    let order = 0;
    for (const photo of kept) {
      await pool.query('UPDATE item_photos SET sort_order = ? WHERE id = ?', [order++, photo.id]);
    }
    for (const file of req.files) {
      await pool.query(
        'INSERT INTO item_photos (item_id, url, sort_order) VALUES (?, ?, ?)',
        [req.params.id, file.filename, order++]
      );
    }
  }

  res.json({ message: "Artículo actualizado correctamente" });
}

async function deleteItem(req, res, next) {
  const item = await ItemModel.findById(req.params.id);
  if (!item) return res.status(404).json({ error: "Artículo no encontrado" });

  // Solo el propietario o un admin pueden eliminar
  if (item.user_id !== req.user.id && req.user.role !== "admin") {
    const err = new Error("No tienes permiso para eliminar este artículo");
    err.status = 403;
    return next(err);
  }

  await ItemModel.remove(req.params.id);
  res.json({ message: "Artículo eliminado correctamente" });
}

async function sellItem(req, res, next) {
  const item = await ItemModel.findById(req.params.id);
  if (!item) return res.status(404).json({ error: "Artículo no encontrado" });

  // Solo el propietario puede marcar su artículo como vendido (ni siquiera el admin)
  if (item.user_id !== req.user.id) {
    const err = new Error("No tienes permiso para realizar esta acción");
    err.status = 403;
    return next(err);
  }

  // Solo tiene sentido marcar como vendido si está publicado
  if (item.status !== "published") {
    return res
      .status(400)
      .json({
        error: "Solo se pueden marcar como vendidos los artículos publicados",
      });
  }

  await ItemModel.updateStatus(req.params.id, "sold");
  res.json({ message: "Artículo marcado como vendido" });
}

module.exports = {
  getItems,
  getItem,
  getUserItems,
  createItem,
  updateItem,
  deleteItem,
  sellItem,
};
