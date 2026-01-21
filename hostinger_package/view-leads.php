<?php
/**
 * SIMPLE LEADS DASHBOARD
 * Password protected view of your leads
 */

// --- CONFIGURATION ---
$ADMIN_PASSWORD = "solar"; // <--- CHANGE THIS PASSWORD IF YOU WANT
// ---------------------

session_start();

// Handle Login
if (isset($_POST['password'])) {
    if ($_POST['password'] === $ADMIN_PASSWORD) {
        $_SESSION['logged_in'] = true;
    } else {
        $error = "Incorrect password";
    }
}

// Handle Logout
if (isset($_GET['logout'])) {
    session_destroy();
    header("Location: view-leads.php");
    exit;
}

// Show Login Form if not logged in
if (!isset($_SESSION['logged_in']) || $_SESSION['logged_in'] !== true) {
?>
<!DOCTYPE html>
<html>
<head>
    <title>Login - Leads Dashboard</title>
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-gray-100 h-screen flex items-center justify-center">
    <div class="bg-white p-8 rounded-lg shadow-md w-full max-w-sm">
        <h1 class="text-2xl font-bold mb-6 text-center text-gray-800">Leads Dashboard</h1>
        <?php if(isset($error)) echo "<p class='text-red-500 mb-4 text-center'>$error</p>"; ?>
        <form method="post">
            <div class="mb-4">
                <label class="block text-gray-700 text-sm font-bold mb-2">Password</label>
                <input type="password" name="password" class="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline" placeholder="Enter password">
            </div>
            <button type="submit" class="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded w-full">
                Login
            </button>
            <p class="text-xs text-gray-500 mt-4 text-center">Default password is: <b>solar</b></p>
        </form>
    </div>
</body>
</html>
<?php
    exit;
}

// Load Data
$jsonFile = 'leads_database.json';
$leads = [];
if (file_exists($jsonFile)) {
    $jsonData = file_get_contents($jsonFile);
    $leads = json_decode($jsonData, true);
    if (!is_array($leads)) $leads = [];
}
?>

<!DOCTYPE html>
<html>
<head>
    <title>Leads Dashboard</title>
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-gray-50 min-h-screen">
    <nav class="bg-blue-900 text-white shadow-lg">
        <div class="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
            <div class="flex items-center gap-2">
                <span class="font-bold text-xl">Solar Leads</span>
                <span class="bg-blue-700 text-xs px-2 py-1 rounded-full"><?php echo count($leads); ?> Total</span>
            </div>
            <a href="?logout=true" class="text-sm bg-blue-800 hover:bg-blue-700 px-3 py-1 rounded transition">Logout</a>
        </div>
    </nav>

    <div class="max-w-7xl mx-auto px-4 py-8">
        <?php if (empty($leads)): ?>
            <div class="bg-white rounded-lg shadow p-12 text-center">
                <div class="text-gray-400 text-6xl mb-4">📂</div>
                <h3 class="text-xl font-medium text-gray-900">No leads yet</h3>
                <p class="text-gray-500 mt-2">Form submissions will appear here automatically.</p>
            </div>
        <?php else: ?>
            <div class="bg-white shadow-md rounded-lg overflow-hidden overflow-x-auto">
                <table class="min-w-full divide-y divide-gray-200">
                    <thead class="bg-gray-50">
                        <tr>
                            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name/Contact</th>
                            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Property Info</th>
                            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">System Details</th>
                            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Financials</th>
                            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Notes/Files</th>
                        </tr>
                    </thead>
                    <tbody class="bg-white divide-y divide-gray-200">
                        <?php foreach ($leads as $lead): ?>
                            <tr class="hover:bg-gray-50 transition align-top">
                                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                    <?php echo isset($lead['submission_date']) ? date('M d, Y h:i A', strtotime($lead['submission_date'])) : 'N/A'; ?>
                                </td>
                                <td class="px-6 py-4">
                                    <div class="text-sm font-bold text-gray-900">
                                        <?php echo htmlspecialchars(($lead['first_name'] ?? '') . ' ' . ($lead['last_name'] ?? '')); ?>
                                    </div>
                                    <div class="text-sm text-gray-600"><?php echo htmlspecialchars($lead['phone'] ?? ''); ?></div>
                                    <div class="text-sm text-blue-600 underline"><?php echo htmlspecialchars($lead['email'] ?? ''); ?></div>
                                    <div class="mt-2 text-xs text-gray-400"><?php echo htmlspecialchars($lead['address'] ?? ''); ?></div>
                                    <?php if(!empty($lead['address_lat'])): ?>
                                        <div class="text-xs text-gray-400 mt-1">
                                            <a href="https://maps.google.com/?q=<?php echo $lead['address_lat']; ?>,<?php echo $lead['address_lng']; ?>" target="_blank" class="text-blue-500 hover:underline">
                                                📍 View Map
                                            </a>
                                            (<?php echo number_format((float)$lead['address_lat'], 4); ?>, <?php echo number_format((float)$lead['address_lng'], 4); ?>)
                                        </div>
                                    <?php endif; ?>
                                </td>
                                <td class="px-6 py-4 text-sm text-gray-700">
                                    <div><span class="font-semibold">Provider:</span> <?php echo htmlspecialchars($lead['utility_provider'] ?? '-'); ?></div>
                                    <div><span class="font-semibold">Rate:</span> <?php echo htmlspecialchars($lead['rate_type'] ?? '-'); ?></div>
                                    <div class="mt-1"><span class="font-semibold">Consultant:</span> <?php echo htmlspecialchars($lead['energy_consultant'] ?? '-'); ?></div>
                                </td>
                                <td class="px-6 py-4 text-sm text-gray-700">
                                    <div><span class="font-semibold">Add-on:</span> <?php echo htmlspecialchars($lead['system_addon'] ?? '-'); ?></div>
                                    <div><span class="font-semibold">Removal:</span> <?php echo htmlspecialchars($lead['system_removal'] ?? '-'); ?></div>
                                </td>
                                <td class="px-6 py-4 text-sm text-gray-700">
                                    <div class="font-medium text-green-700">Bill: $<?php echo htmlspecialchars($lead['average_bill'] ?? '0'); ?></div>
                                    <div class="mt-1 text-xs">Discount: <span class="font-semibold text-amber-600"><?php echo htmlspecialchars($lead['discount_type'] ?? 'None'); ?></span></div>
                                </td>
                                <td class="px-6 py-4 text-sm text-gray-500">
                                    <?php if (!empty($lead['proposal_notes'])): ?>
                                        <div class="bg-yellow-50 p-2 rounded border border-yellow-100 text-xs text-gray-700 mb-2 max-w-xs">
                                            <?php echo nl2br(htmlspecialchars($lead['proposal_notes'])); ?>
                                        </div>
                                    <?php endif; ?>
                                    
                                    <div class="flex flex-col gap-2 mt-2">
                                        <?php 
                                        // Legacy: Single Link
                                        if (!empty($lead['usage_info_link'])) {
                                            echo '<a href="' . htmlspecialchars($lead['usage_info_link']) . '" target="_blank" class="inline-flex items-center text-xs bg-blue-50 text-blue-700 px-2 py-1 rounded border border-blue-200 hover:bg-blue-100">📄 View Usage Bill</a>';
                                        }
                                        // New: Multiple Files
                                        if (!empty($lead['usage_files']) && is_array($lead['usage_files'])) {
                                            foreach($lead['usage_files'] as $file) {
                                                echo '<a href="' . htmlspecialchars($file['path']) . '" target="_blank" class="inline-flex items-center text-xs bg-blue-50 text-blue-700 px-2 py-1 rounded border border-blue-200 hover:bg-blue-100">📄 ' . htmlspecialchars($file['original_name']) . '</a>';
                                            }
                                        }
                                        ?>
                                        
                                        <?php 
                                        // Legacy: Single Link
                                        if (!empty($lead['discount_proof_link'])) {
                                            echo '<a href="' . htmlspecialchars($lead['discount_proof_link']) . '" target="_blank" class="inline-flex items-center text-xs bg-amber-50 text-amber-700 px-2 py-1 rounded border border-amber-200 hover:bg-amber-100">💳 Discount Proof</a>';
                                        }
                                        // New: Multiple Files
                                        if (!empty($lead['discount_files']) && is_array($lead['discount_files'])) {
                                            foreach($lead['discount_files'] as $file) {
                                                echo '<a href="' . htmlspecialchars($file['path']) . '" target="_blank" class="inline-flex items-center text-xs bg-amber-50 text-amber-700 px-2 py-1 rounded border border-amber-200 hover:bg-amber-100">💳 ' . htmlspecialchars($file['original_name']) . '</a>';
                                            }
                                        }
                                        ?>
                                    </div>
                                </td>
                            </tr>
                        <?php endforeach; ?>
                    </tbody>
                </table>
            </div>
        <?php endif; ?>
    </div>
</body>
</html>
