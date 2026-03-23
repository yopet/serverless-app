// ============================================================
// functions/index.js
// Firebase Cloud Function (serverless) para consultar Firestore
// Despliegue: firebase deploy --only functions
// ============================================================

const functions = require("firebase-functions");
const admin = require("firebase-admin");

admin.initializeApp();
const db = admin.firestore();

/**
 * Función serverless HTTP: getShows
 * GET /getShows                       → Retorna los primeros 50 shows
 * GET /getShows?field=show_id&q=s1    → Busca por ID exacto
 * GET /getShows?field=title&q=Narcos  → Busca por título (prefijo)
 */
exports.getShows = functions.https.onRequest(async (req, res) => {
  // Habilitar CORS para llamadas desde el frontend
  res.set("Access-Control-Allow-Origin", "*");
  res.set("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.set("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.status(204).send("");
    return;
  }

  try {
    const { field, q } = req.query;

    let query;

    if (q && field === "show_id") {
      // Búsqueda exacta por ID
      query = db.collection("shows")
        .where("show_id", "==", q.trim())
        .limit(1);

    } else if (q && field === "title") {
      // Búsqueda por prefijo de título (Firestore no tiene full-text search)
      const searchTerm = q.trim();
      query = db.collection("shows")
        .orderBy("title")
        .startAt(searchTerm)
        .endAt(searchTerm + "\uf8ff")
        .limit(30);

    } else {
      // Sin filtros: retorna los primeros 50 registros
      query = db.collection("shows")
        .orderBy("release_year", "desc")
        .limit(50);
    }

    const snapshot = await query.get();
    const shows = [];

    snapshot.forEach((doc) => {
      shows.push({ id: doc.id, ...doc.data() });
    });

    res.status(200).json({
      success: true,
      count: shows.length,
      data: shows,
    });

  } catch (error) {
    console.error("Error en getShows:", error);
    res.status(500).json({
      success: false,
      message: "Error interno del servidor",
      error: error.message,
    });
  }
});
