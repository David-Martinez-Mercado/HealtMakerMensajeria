const fs = require("fs");
const path = require("path");
const handleIncomingMessage = require("./messageHandling");

const router = require("express").Router();

// Asegurar que existe el directorio de logs
const logsDir = path.join(__dirname, "logs");
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir);
}

router.post("/webhook", async (req, res) => {
  const payload = req.body;

  // Log detallado para diagnóstico
  const logEntry = `
${new Date().toISOString()} - WEBHOOK RECEIVED:
- Method: ${req.method}
- URL: ${req.url}
- Headers: ${JSON.stringify(req.headers)}
- Payload: ${JSON.stringify(payload)}
----------------------------------------\n`;

  fs.appendFileSync(path.join(__dirname, "logs", "webhook_log.txt"), logEntry);

  // Procesar si es de tipo válido
  if (
    payload?.object === "whatsapp" ||
    payload?.object === "whatsapp_business_account"
  ) {
    try {
      await handleIncomingMessage(payload);
    } catch (err) {
      console.error("Error en handleIncomingMessage:", err);
      fs.appendFileSync(path.join(__dirname, "logs", "error_log.txt"), 
        `${new Date().toISOString()} - ERROR: ${err.message}\n${err.stack}\n\n`);
    }
  } else {
    console.warn("Payload ignorado: tipo no válido:", payload?.object);
  }

  res.sendStatus(200);
});

module.exports = router;