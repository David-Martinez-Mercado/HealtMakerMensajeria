const axios = require("axios");
const fs = require("fs");

const templates = {
  MENU_INICIO: "inicio_opciones",
  MENU_HOY: "inicio_opciones", 
  CALCULO: "inicio_opciones",
  ERROR_GENERICO: "inicio_opciones",
};

// Utilidad para limpiar texto y asegurar longitud
function sanitize(text) {
  const cleaned = text.replace(/[\n\t]+/g, " ").replace(/\s{2,}/g, " ").trim();
  return cleaned.slice(0, 1024);
}

// Token de acceso generado en la consola de Meta
const accessToken = "   ";

// Phone Number ID de tu WhatsApp Business
const phoneNumberId = "   ";


// Función para limpiar y validar el número
function procesarNumero(to) {
  if (!to) throw new Error("Número de destinatario no válido");
  return to.startsWith("521") ? to.replace(/^521/, "52") : to;
}
 
// Función genérica para construir y enviar payloads
async function enviarPayload(to, templateName, components = []) {
  const url = `https://graph.facebook.com/v23.0/${phoneNumberId}/messages`;
  to = procesarNumero(to);

  const payload = {
    messaging_product: "whatsapp",
    to,
    type: "template",
    template: {
      name: templateName,
      language: { code: "es_MX" },
      components,
    },
  };

  const headers = {
    Authorization: `Bearer ${accessToken}`,
    "Content-Type": "application/json",
  };

  try {
    const response = await axios.post(url, payload, { headers });
    logExitoso(payload, response.data);
    return response.data;
  } catch (error) {
    logError(payload, error);
    throw error;
  }
}

// Funciones específicas
async function enviarPlantillaWhatsApp(to, templateName, text = "") {
  const components = text
    ? [
        {
          type: "body",
          parameters: [{ type: "text", text: sanitize(text) }],
        },
      ]
    : [];
  await enviarPayload(to, templateName, components);
}

async function enviarPlantillaErrorGenerico(to, errorMessage) {
  const components = [
    {
      type: "body",
      parameters: [{ type: "text", text: errorMessage }],
    },
  ];
  await enviarPayload(to, templates.ERROR_GENERICO, components);
}

async function enviarMensajeTexto(to, text) {
  const url = `https://graph.facebook.com/v23.0/${phoneNumberId}/messages`;
  const payload = {
    messaging_product: "whatsapp",
    to: procesarNumero(to),
    type: "text",
    text: { body: text },
  };

  const headers = {
    Authorization: `Bearer ${accessToken}`,
    "Content-Type": "application/json",
  };

  try {
    const response = await axios.post(url, payload, { headers });
    logExitoso(payload, response.data);
    return response.data;
  } catch (error) {
    logError(payload, error);
    throw error;
  }
}

// FUNCIÓN NUEVA: Enviar mensaje con botones interactivos
async function enviarMensajeConBotones(to, text, buttons) {
  const url = `https://graph.facebook.com/v23.0/${phoneNumberId}/messages`;
  
  const payload = {
    messaging_product: "whatsapp",
    to: procesarNumero(to),
    type: "interactive",
    interactive: {
      type: "button",
      body: {
        text: text
      },
      action: {
        buttons: buttons.slice(0, 3) // Máximo 3 botones
      }
    }
  };

  const headers = {
    Authorization: `Bearer ${accessToken}`,
    "Content-Type": "application/json",
  };

  try {
    const response = await axios.post(url, payload, { headers });
    logExitoso(payload, response.data);
    return response.data;
  } catch (error) {
    logError(payload, error);
    throw error;
  }
}

// FUNCIÓN NUEVA: Enviar ubicación
async function enviarUbicacion(to, lat, lon, name, address) {
  const url = `https://graph.facebook.com/v23.0/${phoneNumberId}/messages`;
  
  const payload = {
    messaging_product: "whatsapp",
    to: procesarNumero(to),
    type: "location",
    location: {
      latitude: lat,
      longitude: lon,
      name: name || "Ubicación del paciente",
      address: address || "Ubicación proporcionada por el dispositivo"
    }
  };

  const headers = {
    Authorization: `Bearer ${accessToken}`,
    "Content-Type": "application/json",
  };

  try {
    const response = await axios.post(url, payload, { headers });
    logExitoso(payload, response.data);
    return response.data;
  } catch (error) {
    logError(payload, error);
    throw error;
  }
}

// Funciones auxiliares para logging
function logExitoso(payload, responseData) {
  const logMessage = `${new Date().toISOString()} - Enviado: ${JSON.stringify(payload)}\nRespuesta: ${JSON.stringify(responseData)}\n`;
  fs.appendFileSync("whatsapp_log.txt", logMessage);
  console.log("✅ Mensaje enviado exitosamente");
}

function logError(payload, error) {
  const errorData = error.response?.data || error.message;
  const logMessage = `${new Date().toISOString()} - Error enviando: ${JSON.stringify(payload)}\nError: ${JSON.stringify(errorData)}\n`;
  fs.appendFileSync("whatsapp_log.txt", logMessage);
  console.error("❌ Error enviando mensaje:", errorData);
}

module.exports = {
  enviarPayload,
  templates,
  enviarPlantillaWhatsApp,
  enviarPlantillaErrorGenerico,
  enviarMensajeTexto,
  enviarMensajeConBotones,
  enviarUbicacion
};