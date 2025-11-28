<?php
// api/familiares.php - Versión CORREGIDA
header('Content-Type: application/json');

try {
    $input = json_decode(file_get_contents('php://input'), true);
    $telefono = $input['telefono'] ?? '';
    
    if (empty($telefono)) {
        throw new Exception('Teléfono requerido');
    }
    
    // Conexión a tu base de datos
    $pdo = new PDO("mysql:host=localhost;dbname=vital_monitor_private", "root", "");
    
    // Consulta que SOLO devuelve códigos que existen en pacientes
    $stmt = $pdo->prepare("
        SELECT 
            p.codigo, 
            p.nombre_paciente as nombre,
            'Paciente' as relacion
        FROM pacientes p 
        WHERE p.codigo IS NOT NULL 
          AND p.codigo != ''
          AND (p.contacto_emergencia LIKE ? OR EXISTS (
            SELECT 1 FROM usuarios u 
            WHERE u.id = p.id_usuario 
            AND (u.telefono = ? OR u.contacto_emergencia LIKE ?)
          ))
        ORDER BY p.nombre_paciente
    ");
    
    $likeTelefono = "%$telefono%";
    $stmt->execute([$likeTelefono, $telefono, $likeTelefono]);
    $familiares = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // DEBUG: Ver qué se está devolviendo
    error_log("Familiares encontrados para $telefono: " . json_encode($familiares));
    
    echo json_encode([
        'success' => true,
        'telefono_consultado' => $telefono,
        'total_familiares' => count($familiares),
        'familiares' => $familiares
    ]);
    
} catch (Exception $e) {
    error_log("Error en familiares.php: " . $e->getMessage());
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ]);
}
?>