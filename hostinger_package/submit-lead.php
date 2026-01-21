<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST");
header("Content-Type: application/json");

// Ensure uploads directory exists
$uploadDir = 'uploads/';
if (!file_exists($uploadDir)) {
    mkdir($uploadDir, 0777, true);
}

// Get POST data
$data = $_POST;
$data['submission_date'] = date('Y-m-d H:i:s');
$data['usage_files'] = [];
$data['discount_files'] = [];

// Helper function to process file uploads (handles both single and multiple files)
function processFiles($inputName, $targetDir) {
    $processedFiles = [];
    
    if (!isset($_FILES[$inputName])) {
        return $processedFiles;
    }

    $fileInput = $_FILES[$inputName];
    
    // Normalize structure to array format even if single file
    $fileArray = [];
    if (is_array($fileInput['name'])) {
        $count = count($fileInput['name']);
        for ($i = 0; $i < $count; $i++) {
            $fileArray[] = [
                'name' => $fileInput['name'][$i],
                'type' => $fileInput['type'][$i],
                'tmp_name' => $fileInput['tmp_name'][$i],
                'error' => $fileInput['error'][$i],
                'size' => $fileInput['size'][$i]
            ];
        }
    } else {
        $fileArray[] = $fileInput;
    }

    // Process each file
    foreach ($fileArray as $file) {
        if ($file['error'] === UPLOAD_ERR_OK) {
            $originalName = basename($file['name']);
            // Sanitize filename to prevent issues
            $safeName = preg_replace("/[^a-zA-Z0-9\._-]/", "", $originalName);
            // Add timestamp to prevent overwrites
            $finalName = time() . '_' . $safeName;
            $targetPath = $targetDir . $finalName;

            if (move_uploaded_file($file['tmp_name'], $targetPath)) {
                $processedFiles[] = [
                    'original_name' => $originalName,
                    'filename' => $finalName,
                    'path' => $targetPath
                ];
            }
        }
    }

    return $processedFiles;
}

// Process Uploads
$data['usage_files'] = processFiles('usage_info', $uploadDir);
$data['discount_files'] = processFiles('discount_proof', $uploadDir);

// Remove raw POST fields that were for files (optional cleanup)
// unset($data['usage_info']); 
// unset($data['discount_proof']);

// Save to JSON Database
$jsonFile = 'leads_database.json';
$leads = [];

if (file_exists($jsonFile)) {
    $jsonContent = file_get_contents($jsonFile);
    $leads = json_decode($jsonContent, true);
    if (!is_array($leads)) {
        $leads = [];
    }
}

// Add new lead to the beginning of the array
array_unshift($leads, $data);

// Save back to file
if (file_put_contents($jsonFile, json_encode($leads, JSON_PRETTY_PRINT))) {
    echo json_encode([
        'status' => 'success', 
        'message' => 'Lead saved successfully',
        'usage_files_count' => count($data['usage_files']),
        'discount_files_count' => count($data['discount_files'])
    ]);
} else {
    http_response_code(500);
    echo json_encode(['status' => 'error', 'message' => 'Failed to write to database']);
}
?>