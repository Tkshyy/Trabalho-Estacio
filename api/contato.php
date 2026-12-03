<?php
require_once __DIR__ . '/armazenamento.php';

header('Content-Type: application/json; charset=utf-8');

function responderContato($dados, $status = 200)
{
    http_response_code($status);
    echo json_encode($dados, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: POST');
    responderContato(['error' => 'Método não permitido.'], 405);
}

$dados = json_decode(file_get_contents('php://input'), true);
if (!is_array($dados)) {
    responderContato(['error' => 'Envie os dados do formulário em formato JSON.'], 400);
}

$nome = trim($dados['name'] ?? '');
$email = trim($dados['email'] ?? '');
$mensagem = trim($dados['message'] ?? '');

if ($nome === '' || strlen($nome) > 150) {
    responderContato(['error' => 'Informe seu nome (até 150 caracteres).'], 400);
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 254) {
    responderContato(['error' => 'Informe um endereço de e-mail válido.'], 400);
}
if ($mensagem === '' || strlen($mensagem) > 5000) {
    responderContato(['error' => 'A mensagem é obrigatória e deve ter até 5000 caracteres.'], 400);
}

try {
    alterarDados('mensagens.json', [], function (&$mensagens) use ($nome, $email, $mensagem) {
        $mensagens[] = [
            'name' => $nome,
            'email' => $email,
            'message' => $mensagem,
            'created_at' => date(DATE_ATOM),
        ];
    });

    responderContato(['message' => 'Mensagem salva. Obrigado pelo contato!'], 201);
} catch (Throwable $error) {
    error_log($error->getMessage());
    responderContato(['error' => 'Não foi possível salvar a mensagem. Confira as permissões da pasta dados.'], 500);
}
