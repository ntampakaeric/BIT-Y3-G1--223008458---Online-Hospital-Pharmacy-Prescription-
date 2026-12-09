<?php
declare(strict_types=1);
// Front controller: every request enters here.

require __DIR__ . '/../src/Support/helpers.php';

spl_autoload_register(function (string $class): void {
    $prefix = 'App\\';
    if (strncmp($class, $prefix, strlen($prefix)) !== 0) {
        return;
    }
    $file = __DIR__ . '/../src/' . str_replace('\\', '/', substr($class, strlen($prefix))) . '.php';
    if (is_file($file)) {
        require $file;
    }
});

use App\Controllers\{ApiController, AuthController, PatientController, PrescriptionController};
use App\Support\{Auth, Csrf, View};

ini_set('display_errors', config('debug') ? '1' : '0');
error_reporting(E_ALL);

// Private log + generic public message (never leak SQL, paths or credentials).
set_exception_handler(function (Throwable $e): void {
    while (ob_get_level() > 0) {
        ob_end_clean();
    }
    $ref = bin2hex(random_bytes(4));
    $file = (string)config('log_file');
    if (!is_dir(dirname($file))) {
        @mkdir(dirname($file), 0750, true);
    }
    @error_log(sprintf(
        "[%s] ref=%s route=%s %s: %s in %s:%d\n%s\n",
        date('c'), $ref, $_GET['route'] ?? '-', get_class($e), $e->getMessage(), $e->getFile(), $e->getLine(), $e->getTraceAsString()
    ), 3, $file);
    http_response_code(500);
    if (($_GET['route'] ?? '') === 'api-prescriptions') {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['message' => 'Server error. Reference: ' . $ref]);
        return;
    }
    try {
        View::render('errors/error', [
            'title' => 'Server error', 'code' => 500, 'ref' => $ref,
            'message' => config('debug') ? $e->getMessage() : 'Something went wrong. Please try again later.',
        ], 500);
    } catch (Throwable $t) {
        echo 'Server error. Reference: ' . htmlspecialchars($ref);
    }
});

header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: same-origin');
header("Content-Security-Policy: default-src 'self'; frame-ancestors 'none'");

Auth::start();

$routes = [
    'login'               => [AuthController::class,         ['GET' => 'loginForm', 'POST' => 'login']],
    'register'            => [AuthController::class,         ['GET' => 'registerForm', 'POST' => 'register']],
    'logout'              => [AuthController::class,         ['POST' => 'logout']],
    'patients'            => [PatientController::class,      ['GET' => 'index']],
    'patient'             => [PatientController::class,      ['GET' => 'show']],
    'patient-form'        => [PatientController::class,      ['GET' => 'form', 'POST' => 'save']],
    'patient-delete'      => [PatientController::class,      ['POST' => 'delete']],
    'prescriptions'       => [PrescriptionController::class, ['GET' => 'index']],
    'prescription'        => [PrescriptionController::class, ['GET' => 'show']],
    'prescription-form'   => [PrescriptionController::class, ['GET' => 'form', 'POST' => 'save']],
    'prescription-delete' => [PrescriptionController::class, ['POST' => 'delete']],
    'prescription-status' => [PrescriptionController::class, ['POST' => 'status']],
    'api-prescriptions'   => [ApiController::class,          ['GET' => 'prescriptions']],
];

$route = $_GET['route'] ?? (Auth::check() ? 'prescriptions' : 'login');
$route = is_string($route) ? $route : '';
if (!isset($routes[$route])) {
    abort(404, 'Page not found.');
}

[$class, $methods] = $routes[$route];
$httpMethod = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if (!isset($methods[$httpMethod])) {
    header('Allow: ' . implode(', ', array_keys($methods)));
    abort(405, 'Method not allowed.');
}

// CSRF: every state-changing request must carry the session token.
if ($httpMethod === 'POST' && !Csrf::verify($_POST['csrf'] ?? null)) {
    abort(403, 'Invalid or missing security token. Reload the page and try again.');
}

(new $class())->{$methods[$httpMethod]}();
