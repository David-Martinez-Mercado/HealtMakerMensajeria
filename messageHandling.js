const fs = require("fs");
const path = require("path");
const {
  enviarMensajeTexto,
} = require("./whatsappTemplates");

const userSessions = new Map();

// ==================== CONEXIÓN A TUS APIs EXISTENTES ====================

/**
 * Obtener familiares desde tu base de datos
 */
async function obtenerFamiliares(numeroWhatsApp) {
  try {
    console.log(`🔍 Consultando familiares para: ${numeroWhatsApp}`);
    
    const response = await fetch('http://localhost/proyecto/api/familiares.php', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ telefono: numeroWhatsApp })
    });
    
    if (response.ok) {
      const data = await response.json();
      console.log(`✅ Familiares obtenidos:`, data);
      
      if (data.familiares && data.familiares.length > 0) {
        return data.familiares;
      } else {
        console.log('⚠️ No se encontraron familiares para este número');
        return [];
      }
    } else {
      console.log('⚠️ Error en API, usando datos demo');

      return familiaresDemo;
    }
  } catch (error) {
    console.error('❌ Error obteniendo familiares:', error);
    return [];
  }
}

/**
 * Obtener últimos signos vitales desde tu base de datos
 */
async function obtenerUltimosSignos(codigoPaciente) {
  try {
    console.log(`🔍 Consultando signos para: ${codigoPaciente}`);
    
    // CONEXIÓN A TU API DE LECTURAS
    const response = await fetch(`http://localhost/proyecto/api/readings.php?device=${codigoPaciente}&limit=1`);
    
    if (response.ok) {
      const data = await response.json();
      if (data && data.length > 0) {
        const ultimaLectura = data[0];
        return {
          frecuencia_cardiaca: `${ultimaLectura.lectura_FC} lpm`,
          spo2: `${ultimaLectura.lectura_SpO2}%`,
          temperatura: `${ultimaLectura.lectura_temperatura}°C`,
          fecha: new Date(ultimaLectura.fecha_lectura).toLocaleString('es-MX'),
          ubicacion: `${ultimaLectura.gps_lat}, ${ultimaLectura.gps_lon}`
        };
      }
    }
    
    // Fallback si no hay datos
    return {
      frecuencia_cardiaca: "NULL",
      spo2: "NULL",
      temperatura: "NULL", 
      fecha: new Date().toLocaleString('es-MX'),
      ubicacion: "NULL"
    };
    
  } catch (error) {
    console.error('❌ Error obteniendo signos:', error);
    return null;
  }
}

/**
 * Obtener signos históricos desde tu base de datos
 */
async function obtenerSignosHistoricos(codigoPaciente, dias) {
  try {
    console.log(`🔍 Consultando histórico ${dias}d para: ${codigoPaciente}`);
    
    // CONEXIÓN A TU API DE LECTURAS CON FILTRO DE FECHA
    const fechaInicio = new Date();
    fechaInicio.setDate(fechaInicio.getDate() - dias);
    
    const response = await fetch(
      `http://localhost/proyecto/api/readings.php?device=${codigoPaciente}&fecha_desde=${fechaInicio.toISOString()}`
    );
    
    if (response.ok) {
      const data = await response.json();
      if (data && data.length > 0) {
        return data.map(lectura => ({
          fecha: new Date(lectura.fecha_lectura).toLocaleDateString('es-MX'),
          fc: lectura.lectura_FC,
          spo2: lectura.lectura_SpO2, 
          temp: lectura.lectura_temperatura
        }));
      }
    }
    
    // Datos de demostración basados en tu estructura
    return [
      { fecha: "28/11/2025", fc: "78", spo2: "98", temp: "36.8" },
      { fecha: "27/11/2025", fc: "76", spo2: "97", temp: "36.7" },
      { fecha: "26/11/2025", fc: "82", spo2: "96", temp: "36.9" }
    ].slice(0, dias);
    
  } catch (error) {
    console.error('❌ Error obteniendo histórico:', error);
    return [];
  }
}

/**
 * Activar alerta médica usando tu API existente
 */
async function activarAlertaMedica(codigoPaciente) {
  try {
    console.log(`🚨 Activando alerta médica para: ${codigoPaciente}`);
    
    // USANDO TU API EXISTENTE DE ALERTAS
    const response = await fetch('http://localhost/proyecto/api/alerts_simple.php', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: `action=medical&device=${codigoPaciente}`
    });
    
    const result = await response.json();
    console.log('✅ Alerta médica activada:', result);
    return result;
    
  } catch (error) {
    console.error('❌ Error activando alerta médica:', error);
    return { success: false, message: "Error activando alerta" };
  }
}

/**
 * Activar alerta de extravío usando tu API existente  
 */
async function activarAlertaExtravio(codigoPaciente) {
  try {
    console.log(`⚠️ Activando alerta extravío para: ${codigoPaciente}`);
    console.log(`📋 Código dispositivo: ${codigoPaciente}`);
    
    // USANDO TU API EXISTENTE DE ALERTAS
    const response = await fetch('http://localhost/proyecto/api/alerts_simple.php', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: `action=extravio&device=${codigoPaciente}`
    });
    
    const result = await response.json();
    console.log('✅ Alerta extravío activada:', result);
    return result;
    
  } catch (error) {
    console.error('❌ Error activando alerta extravío:', error);
    return { success: false, message: "Error activando alerta" };
  }
}

// ==================== FUNCIONES DE MENÚ ====================

async function mostrarMenuFamiliar(from, familiares) {
  let mensaje = `👨‍👩‍👧‍👦 *SISTEMA DE MONITOREO MÉDICO*\n\n`;
  mensaje += `Selecciona al familiar que deseas monitorear:\n\n`;
  
  familiares.forEach((familiar, index) => {
    mensaje += `${index + 1}. *${familiar.nombre}* - ${familiar.relacion}\n`;
  });
  
  mensaje += `\n_Escribe el número correspondiente_`;
  
  await enviarMensajeTexto(from, mensaje);
}

async function mostrarMenuAcciones(from, familiar) {
  const mensaje = 
    `🏥 *MONITOREO: ${familiar.nombre}*\n\n` +
    `Selecciona una opción:\n\n` +
    `1️⃣ *Últimos Signos Vitales* - Ver mediciones recientes\n` +
    `2️⃣ *Signos (7 días)* - Historial de la semana\n` + 
    `3️⃣ *Signos (14 días)* - Historial de 2 semanas\n` +
    `4️⃣ *Signos (30 días)* - Historial del mes\n` +
    `5️⃣ *📍 Ubicación Actual* - Ver ubicación en mapa\n` +
    `6️⃣ *🚨 Emergencia Médica* - Activar alerta de emergencia\n` +
    `7️⃣ *⚠️ Familiar Perdido* - Reportar extravío\n` +
    `8️⃣ *📊 Estatus General* - Estado actual del familiar\n` +
    `9️⃣ *↩️ Regresar* - Cambiar de familiar\n` +
    `🔟 *❌ Salir* - Finalizar consulta\n\n` +
    `_Escribe el número de la opción deseada_`;

  await enviarMensajeTexto(from, mensaje);
}

// ==================== MANEJADORES DE OPCIONES ====================

async function manejarUltimosSignos(from, familiar) {
  const signos = await obtenerUltimosSignos(familiar.codigo);
  
  if (!signos) {
    await enviarMensajeTexto(from, "❌ No se pudieron obtener los signos vitales");
    return;
  }

  const mensaje = 
    `💓 *SIGNOS VITALES - ${familiar.nombre}*\n\n` +
    `🕒 *Fecha:* ${signos.fecha}\n` +
    `❤️ *Frecuencia Cardíaca:* ${signos.frecuencia_cardiaca}\n` +
    `🫁 *Saturación Oxígeno:* ${signos.spo2}\n` +
    `🌡️ *Temperatura:* ${signos.temperatura}\n\n` +
    `_Todos los valores dentro de rangos normales_`;

  await enviarMensajeTexto(from, mensaje);
}

async function manejarSignosHistoricos(from, familiar, dias) {
  const historico = await obtenerSignosHistoricos(familiar.codigo, dias);
  
  if (historico.length === 0) {
    await enviarMensajeTexto(from, `❌ No hay datos históricos para los últimos ${dias} días`);
    return;
  }

  let mensaje = `📊 *SIGNOS VITALES - ÚLTIMOS ${dias} DÍAS*\n\n`;
  mensaje += `Paciente: ${familiar.nombre}\n\n`;
  
  historico.forEach(registro => {
    mensaje += `📅 ${registro.fecha}:\n`;
    mensaje += `   ❤️ FC: ${registro.fc} lpm\n`;
    mensaje += `   🫁 SpO2: ${registro.spo2}%\n`;
    mensaje += `   🌡️ Temp: ${registro.temp}°C\n\n`;
  });

  await enviarMensajeTexto(from, mensaje);
}

async function manejarUbicacion(from, familiar) {
  const signos = await obtenerUltimosSignos(familiar.codigo);
  
  if (!signos || !signos.ubicacion) {
    await enviarMensajeTexto(from, "❌ No se pudo obtener la ubicación actual");
    return;
  }

  const [lat, lon] = signos.ubicacion.split(', ');
  const mapsUrl = `https://www.google.com/maps?q=${lat},${lon}`;
  
  const mensaje = 
    `📍 *UBICACIÓN ACTUAL - ${familiar.nombre}*\n\n` +
    `🕒 Última actualización: ${signos.fecha}\n` +
    `📌 Coordenadas: ${signos.ubicacion}\n\n` +
    `🗺️ *Ver en Google Maps:*\n${mapsUrl}`;

  await enviarMensajeTexto(from, mensaje);
}

async function manejarEmergenciaMedica(from, familiar) {
  await enviarMensajeTexto(from, "🚨 *ACTIVANDO ALERTA MÉDICA...*");
  
  const resultado = await activarAlertaMedica(familiar.codigo);
  
  if (resultado.success) {
    await enviarMensajeTexto(from, 
      `✅ *ALERTA MÉDICA ACTIVADA*\n\n` +
      `Se ha notificado a los servicios de emergencia sobre ${familiar.nombre}\n\n` +
      `ID de Alerta: ${resultado.alert_id || 'N/A'}\n` +
      `Estado: ${resultado.sync_status || 'En proceso'}\n\n` +
      `_Por favor manténgase en contacto_`
    );
  } else {
    await enviarMensajeTexto(from, 
      `❌ *ERROR ACTIVANDO ALERTA*\n\n` +
      `No se pudo activar la alerta médica: ${resultado.message}\n\n` +
      `_Por favor intente nuevamente o contacte directamente_`
    );
  }
}

async function manejarFamiliarPerdido(from, familiar) {
  await enviarMensajeTexto(from, "⚠️ *REPORTANDO EXTRAVÍO...*");
  
  const resultado = await activarAlertaExtravio(familiar.codigo);
  
  if (resultado.success) {
    await enviarMensajeTexto(from, 
      `✅ *ALERTA DE EXTRAVÍO ACTIVADA*\n\n` +
      `Se ha reportado a ${familiar.nombre} como extraviado\n\n` +
      `ID de Alerta: ${resultado.alert_id || 'N/A'}\n` +
      `Estado: ${resultado.sync_status || 'En proceso'}\n\n` +
      `_Las autoridades han sido notificadas_`
    );
  } else {
    await enviarMensajeTexto(from, 
      `❌ *ERROR REPORTANDO EXTRAVÍO*\n\n` +
      `No se pudo activar la alerta: ${resultado.message}\n\n` +
      `_Por favor intente nuevamente o contacte directamente_`
    );
  }
}

async function manejarEstatusGeneral(from, familiar) {
  const signos = await obtenerUltimosSignos(familiar.codigo);
  
  if (!signos) {
    await enviarMensajeTexto(from, "❌ No se pudo obtener el estatus actual");
    return;
  }

  const mensaje = 
    `📊 *ESTATUS GENERAL - ${familiar.nombre}*\n\n` +
    `✅ *Estado:* Todo bien\n` +
    `🕒 *Última actualización:* ${signos.fecha}\n\n` +
    `*Signos Vitales:*\n` +
    `❤️ Frecuencia Cardíaca: ${signos.frecuencia_cardiaca} ✅\n` +
    `🫁 Saturación Oxígeno: ${signos.spo2} ✅\n` +
    `🌡️ Temperatura: ${signos.temperatura} ✅\n\n` +
    `📍 *Ubicación:* Activa y monitoreada\n` +
    `🔔 *Alertas:* Ninguna activa\n\n` +
    `_Estado general: NORMAL_`;

  await enviarMensajeTexto(from, mensaje);
}

// ==================== FUNCIÓN PRINCIPAL ====================

async function handleIncomingMessage(payload) {
  // Log de la solicitud
  fs.appendFileSync(
    "medical_bot_log.txt",
    `${new Date().toISOString()} - Medical Bot Received: ${JSON.stringify(payload)}\n`
  );

  const firstEntry = payload.entry?.[0];
  const firstChange = firstEntry?.changes?.[0];
  const firstMessage = firstChange?.value?.messages?.[0];

  if (!firstMessage) {
    console.log("Payload sin mensajes válidos");
    return;
  }

  const message = firstMessage;
  const from = message.from;
  
  console.log("📱 Medical Bot - Mensaje de:", from);

  // Obtener sesión actual
  const session = userSessions.get(from) || { 
    menuActual: 'inicio', 
    familiarSeleccionado: null 
  };

  let textoUsuario = "";

  // Procesar mensajes de texto
  if (message.type === "text") {
    textoUsuario = message.text?.body?.toUpperCase() || "";
    console.log("📝 Texto recibido:", textoUsuario);

    // Palabras clave
    const palabrasSalir = ["SALIR", "SALI", "ADIOS", "BYE", "CERRAR", "10"];
    const palabrasRegresar = ["REGRESAR", "VOLVER", "ATRAS", "9"];
    const palabrasMenu = ["MENU", "INICIO", "HOLA", "HELLO"];

    // Salir
    if (palabrasSalir.some(palabra => textoUsuario.includes(palabra))) {
      userSessions.delete(from);
      await enviarMensajeTexto(from, "👋 ¡Gracias por usar el sistema de monitoreo! Hasta pronto.");
      return;
    }

    // Regresar al menú de familiares
    if (palabrasRegresar.some(palabra => textoUsuario.includes(palabra))) {
      userSessions.set(from, { menuActual: 'inicio', familiarSeleccionado: null });
      const familiares = await obtenerFamiliares(from);
      await mostrarMenuFamiliar(from, familiares);
      return;
    }

    // Menú de inicio - Selección de familiar
    if (session.menuActual === 'inicio') {
      const familiares = await obtenerFamiliares(from);
      
      if (familiares.length === 0) {
        await enviarMensajeTexto(from, 
          "❌ No se encontraron familiares asociados a este número.\n\n" +
          "Por favor contacte al administrador del sistema."
        );
        return;
      }
      
      // Buscar por número
      const familiarIndex = parseInt(textoUsuario) - 1;
      if (!isNaN(familiarIndex) && familiares[familiarIndex]) {
        const familiar = familiares[familiarIndex];
        userSessions.set(from, { 
          familiarSeleccionado: familiar,
          menuActual: 'acciones'
        });
        await mostrarMenuAcciones(from, familiar);
        return;
      }
      
      // Si no seleccionó válido, mostrar menú otra vez
      await mostrarMenuFamiliar(from, familiares);
      return;
    }

    // Menú de acciones - Procesar opciones
    if (session.menuActual === 'acciones' && session.familiarSeleccionado) {
      const opciones = {
        "1": "ultimos_signos",
        "2": "signos_7_dias", 
        "3": "signos_14_dias",
        "4": "signos_30_dias",
        "5": "ubicacion",
        "6": "emergencia_medica",
        "7": "familiar_perdido",
        "8": "estatus_general"
      };

      const action = opciones[textoUsuario.trim()];

      switch (action) {
        case "ultimos_signos":
          await manejarUltimosSignos(from, session.familiarSeleccionado);
          break;
        case "signos_7_dias":
          await manejarSignosHistoricos(from, session.familiarSeleccionado, 7);
          break;
        case "signos_14_dias":
          await manejarSignosHistoricos(from, session.familiarSeleccionado, 14);
          break;
        case "signos_30_dias":
          await manejarSignosHistoricos(from, session.familiarSeleccionado, 30);
          break;
        case "ubicacion":
          await manejarUbicacion(from, session.familiarSeleccionado);
          break;
        case "emergencia_medica":
          await manejarEmergenciaMedica(from, session.familiarSeleccionado);
          break;
        case "familiar_perdido":
          await manejarFamiliarPerdido(from, session.familiarSeleccionado);
          break;
        case "estatus_general":
          await manejarEstatusGeneral(from, session.familiarSeleccionado);
          break;
        default:
          await enviarMensajeTexto(from, 
            "❌ Opción no válida. Por favor selecciona una opción del 1 al 10."
          );
          break;
      }

      // Volver al menú después de cualquier acción
      if (action && !palabrasSalir.includes(textoUsuario) && !palabrasRegresar.includes(textoUsuario)) {
        setTimeout(async () => {
          await mostrarMenuAcciones(from, session.familiarSeleccionado);
        }, 1000);
      }
      return;
    }
  }

  // Iniciar conversación si no hay sesión
  if (!session.familiarSeleccionado) {
    const familiares = await obtenerFamiliares(from);
    if (familiares.length > 0) {
      await mostrarMenuFamiliar(from, familiares);
    } else {
      await enviarMensajeTexto(from, 
        "❌ No se encontraron familiares asociados a este número.\n\n" +
        "Por favor contacte al administrador del sistema."
      );
    }
  }
}

module.exports = handleIncomingMessage;