<?php
declare(strict_types=1);

ini_set('display_errors', '0');
ini_set('log_errors', '1');
ini_set('session.use_strict_mode', '1');
ini_set('session.use_only_cookies', '1');
ini_set('session.cookie_httponly', '1');
ini_set('session.gc_maxlifetime', '7200');

$production = getenv('APP_ENV') === 'production';

$https = (
    !empty($_SERVER['HTTPS']) &&
    $_SERVER['HTTPS'] !== 'off'
) || (
    ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https'
);

if ($production && !$https) {
    http_response_code(503);
    exit('HTTPS obrigatório');
}

header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: strict-origin-when-cross-origin');
header('Cache-Control: no-store');

header(
    "Content-Security-Policy: default-src 'self'; " .
    "script-src 'self'; style-src 'self'; " .
    "img-src 'self' data:; base-uri 'none'; " .
    "frame-ancestors 'none'; form-action 'self'"
);

if ($https) {
    header('Strict-Transport-Security: max-age=31536000');
}

session_name('chale_session');

session_set_cookie_params([
    'lifetime' => 0,
    'path' => '/',
    'secure' => $https || $production,
    'httponly' => true,
    'samesite' => 'Strict'
]);

session_start();

// Expira a sessão após 30 minutos de inatividade
if (
    isset($_SESSION['last_seen']) &&
    time() - (int) $_SESSION['last_seen'] > 1800
) {
    $_SESSION = [];
    session_regenerate_id(true);
}

$_SESSION['last_seen'] = time();

// Conexão com o banco de dados
function db(): PDO
{
    static $pdo;

    if (!$pdo) {
        $pdo = new PDO(
            'mysql:host=' . getenv('DB_HOST') .
            ';dbname=' . getenv('DB_NAME') .
            ';charset=utf8mb4',
            getenv('DB_USER'),
            getenv('DB_PASSWORD'),
            [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false
            ]
        );

        $pdo->exec("SET time_zone = '+00:00'");
    }

    return $pdo;
}

// Envia respostas em JSON
function send(array $data, int $status = 200): never
{
    http_response_code($status);

    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');

    echo json_encode(
        $data,
        JSON_UNESCAPED_UNICODE |
        JSON_INVALID_UTF8_SUBSTITUTE
    );

    exit;
}

// Recebe e valida os dados enviados
function payload(): array
{
    $limit = 32768;

    if ((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > $limit) {
        send(['error' => 'Dados muito grandes'], 413);
    }

    $raw = file_get_contents(
        'php://input',
        false,
        null,
        0,
        $limit + 1
    );

    if ($raw === false) {
        send(['error' => 'Não foi possível ler os dados'], 400);
    }

    if (strlen($raw) > $limit) {
        send(['error' => 'Dados muito grandes'], 413);
    }

    $body = json_decode($raw, true);

    if (!is_array($body)) {
        send(['error' => 'JSON inválido'], 400);
    }

    return $body;
}

// Valida campos de texto
function strvalsafe(
    mixed $v,
    int $max,
    bool $required = true
): string {
    if (
        !is_string($v) ||
        strlen(trim($v)) > $max ||
        ($required && trim($v) === '')
    ) {
        send(['error' => 'Campo inválido'], 422);
    }

    return trim($v);
}

// Retorna os dados do usuário autenticado
function safeUser(): ?array
{
    if (empty($_SESSION['uid'])) {
        return null;
    }

    $s = db()->prepare(
        'SELECT id, name, email, phone, role
         FROM users
         WHERE id = ?'
    );

    $s->execute([$_SESSION['uid']]);

    $user = $s->fetch();

    if (!$user) {
        $_SESSION = [];
        session_regenerate_id(true);

        return null;
    }

    $_SESSION['role'] = $user['role'];

    return $user;
}

// Exige um usuário autenticado
function requireUser(): int
{
    $user = safeUser();

    if (!$user) {
        send(['error' => 'Faça login para continuar'], 401);
    }

    return (int) $user['id'];
}

// Exige permissão administrativa
function requireAdmin(): int
{
    $uid = requireUser();

    if (($_SESSION['role'] ?? '') !== 'admin') {
        send(['error' => 'Sem permissão'], 403);
    }

    return $uid;
}

// Proteção contra requisições não autorizadas
function csrf(): void
{
    if (isset($_SERVER['HTTP_ORIGIN'])) {
        global $https;

        $scheme = $https ? 'https' : 'http';

        $expectedOrigin = $scheme . '://' .
            ($_SERVER['HTTP_HOST'] ?? '');

        $origin = $_SERVER['HTTP_ORIGIN'];

        if (
            !is_string($origin) ||
            !hash_equals(
                strtolower($expectedOrigin),
                strtolower($origin)
            )
        ) {
            send(['error' => 'Origem não autorizada'], 403);
        }
    }

    $token = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? null;
    $sessionToken = $_SESSION['csrf'] ?? null;

    if (
        !is_string($token) ||
        !is_string($sessionToken) ||
        $sessionToken === '' ||
        !hash_equals($sessionToken, $token)
    ) {
        send([
            'error' => 'Sessão expirada. Atualize a página.'
        ], 403);
    }
}

// Gera um novo token de segurança
function resetCsrf(): string
{
    return $_SESSION['csrf'] = bin2hex(random_bytes(32));
}

// Registra acontecimentos relacionados aos pedidos
function logEvent(
    int $order,
    int $actor,
    string $event
): void {
    $s = db()->prepare(
        'INSERT INTO order_events
         (order_id, actor_id, event)
         VALUES (?, ?, ?)'
    );

    $s->execute([$order, $actor, $event]);
}