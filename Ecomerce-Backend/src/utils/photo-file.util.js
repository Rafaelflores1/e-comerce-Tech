const fs = require('fs');
const path = require('path');

// Carpeta real donde Multer guarda las imágenes
const uploadsDir = path.join(__dirname, '../../uploads-imagen');

// Borra del disco el archivo asociado a una url de foto (nombre suelto o con prefijo)
function removePhotoFile(url) {
  if (!url) return;
  const filename = path.basename(url);
  const filePath = path.join(uploadsDir, filename);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
}

module.exports = { uploadsDir, removePhotoFile };
