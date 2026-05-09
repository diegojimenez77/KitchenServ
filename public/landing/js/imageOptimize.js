(function (global) {
  var DEFAULTS = {
    maxWidth: 1600,
    maxHeight: 1600,
    targetBytes: 280 * 1024,
    initialQuality: 0.74,
    minQuality: 0.46,
    qualityStep: 0.08,
    mimeType: "image/jpeg",
  };

  function mergeOptions(opts) {
    var out = {};
    var k;
    for (k in DEFAULTS) out[k] = DEFAULTS[k];
    if (opts && typeof opts === "object") {
      for (k in opts) out[k] = opts[k];
    }
    return out;
  }

  function imageFromFile(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error("No se pudo leer la imagen seleccionada."));
      };
      img.src = url;
    });
  }

  function calcFitSize(w, h, maxW, maxH) {
    if (!(w > 0) || !(h > 0)) return { w: 1, h: 1 };
    var ratio = Math.min(1, maxW / w, maxH / h);
    return {
      w: Math.max(1, Math.round(w * ratio)),
      h: Math.max(1, Math.round(h * ratio)),
    };
  }

  function canvasToBlob(canvas, mimeType, quality) {
    return new Promise(function (resolve, reject) {
      canvas.toBlob(
        function (blob) {
          if (!blob) {
            reject(new Error("No se pudo convertir la imagen comprimida."));
            return;
          }
          resolve(blob);
        },
        mimeType,
        quality
      );
    });
  }

  function fileOrBlobToDataUrl(fileOrBlob) {
    return new Promise(function (resolve, reject) {
      if (!fileOrBlob) {
        resolve("");
        return;
      }
      var r = new FileReader();
      r.onload = function () {
        resolve(r.result);
      };
      r.onerror = function () {
        reject(new Error("No se pudo convertir imagen a Data URL."));
      };
      r.readAsDataURL(fileOrBlob);
    });
  }

  async function optimizeImageFile(file, opts) {
    var o = mergeOptions(opts);
    if (!file || !file.type || file.type.indexOf("image/") !== 0) {
      throw new Error("Archivo de imagen no válido.");
    }

    var img = await imageFromFile(file);
    var fit = calcFitSize(img.naturalWidth || img.width, img.naturalHeight || img.height, o.maxWidth, o.maxHeight);
    var canvas = document.createElement("canvas");
    canvas.width = fit.w;
    canvas.height = fit.h;
    var ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) throw new Error("No se pudo iniciar compresor de imagen.");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, fit.w, fit.h);
    ctx.drawImage(img, 0, 0, fit.w, fit.h);

    var q = o.initialQuality;
    var best = await canvasToBlob(canvas, o.mimeType, q);
    while (best.size > o.targetBytes && q > o.minQuality) {
      q = Math.max(o.minQuality, q - o.qualityStep);
      best = await canvasToBlob(canvas, o.mimeType, q);
      if (q <= o.minQuality) break;
    }

    return {
      blob: best,
      width: fit.w,
      height: fit.h,
      quality: q,
      originalSize: file.size,
      compressedSize: best.size,
      mimeType: o.mimeType,
    };
  }

  global.KITCHENSERV_optimizeImageFile = optimizeImageFile;
  global.KITCHENSERV_fileOrBlobToDataUrl = fileOrBlobToDataUrl;
})(typeof window !== "undefined" ? window : this);
