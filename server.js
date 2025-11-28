const express = require("express");
const bodyParser = require("body-parser");
const cors = require("cors");
const fs = require("fs");
const verifyWebhook = require("./webhookVerification");
const webhookRouter = require("./webhook.js");

const app = express();
const PORT = 3000;

// Middleware para logging de todas las requests
app.use((req, res, next) => {
  const logEntry = `${new Date().toISOString()} - ${req.method} ${req.url} - Origin: ${req.headers.origin}\n`;
  fs.appendFileSync("request_log.txt", logEntry);
  next();
});

app.use(express.json());
app.use(cors());
app.use(bodyParser.json());

// Ruta de verificación (GET) - Para Meta Webhook verification
app.get("/webhook", verifyWebhook);

// Rutas de webhook (POST) - Para recibir mensajes
app.use("/", webhookRouter);

// Ruta de salud del sistema
app.get("/health", (req, res) => {
  res.json({ 
    status: "active", 
    service: "Medical Monitor WhatsApp Bot",
    timestamp: new Date().toISOString(),
    version: "1.0"
  });
});

// Ruta raíz para testing
app.get("/", (req, res) => {
  res.send(`
    <html>
      <head><title>Medical Monitor WhatsApp Bot</title></head>
      <body>
        <h1>🏥 Medical Monitor WhatsApp Bot</h1>
        <p>Servidor funcionando correctamente</p>
        <p><strong>Puerto:</strong> ${PORT}</p>
        <p><a href="/health">Ver estado del sistema</a></p>
      </body>
    </html>
  `);
});

app.listen(PORT, () => {
  console.log(`🏥 Medical Monitor WhatsApp Bot listening on port ${PORT}`);
  console.log(`✅ Servidor listo para recibir mensajes de WhatsApp`);
  fs.appendFileSync('api_log.txt', `[${new Date().toISOString()}] Medical Monitor Bot started on port ${PORT}\n`);
});