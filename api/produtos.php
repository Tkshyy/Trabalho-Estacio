<?php
require_once __DIR__ . '/armazenamento.php';

header('Content-Type: application/json; charset=utf-8');

function responder($dados, $status = 200)
{
    http_response_code($status);
    echo json_encode($dados, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function lerProduto()
{
    $dados = json_decode(file_get_contents('php://input'), true);

    if (!is_array($dados)) {
        responder(['error' => 'Envie os dados do produto em formato JSON.'], 400);
    }

    $produto = [
        'id' => trim($dados['id'] ?? ''),
        'name' => trim($dados['name'] ?? ''),
        'description' => trim($dados['description'] ?? ''),
        'price' => $dados['price'] ?? '',
        'stock' => $dados['stock'] ?? '',
        'image' => trim($dados['image'] ?? ''),
        'category' => trim($dados['category'] ?? ''),
    ];

    if (!preg_match('/^[a-z0-9-]{2,100}$/', $produto['id'])) {
        responder(['error' => 'O identificador do produto é inválido.'], 400);
    }
    if ($produto['name'] === '' || strlen($produto['name']) > 150) {
        responder(['error' => 'Informe um nome com até 150 caracteres.'], 400);
    }
    if ($produto['description'] === '' || strlen($produto['description']) > 2000) {
        responder(['error' => 'Informe uma descrição com até 2000 caracteres.'], 400);
    }
    if (!is_numeric($produto['price']) || $produto['price'] <= 0) {
        responder(['error' => 'O preço precisa ser maior que zero.'], 400);
    }
    if (filter_var($produto['stock'], FILTER_VALIDATE_INT) === false || $produto['stock'] < 0) {
        responder(['error' => 'O estoque precisa ser um número inteiro igual ou maior que zero.'], 400);
    }
    if (!filter_var($produto['image'], FILTER_VALIDATE_URL) ||
        !in_array(parse_url($produto['image'], PHP_URL_SCHEME), ['http', 'https'], true)) {
        responder(['error' => 'Informe uma imagem com endereço http:// ou https://.'], 400);
    }
    if (!in_array($produto['category'], ['mouse', 'teclado', 'pasta', 'outro'], true)) {
        responder(['error' => 'Escolha uma categoria válida.'], 400);
    }

    $produto['price'] = round((float) $produto['price'], 2);
    $produto['stock'] = (int) $produto['stock'];

    return $produto;
}

$metodo = $_SERVER['REQUEST_METHOD'];
$id = $_GET['id'] ?? '';
$arquivo = 'produtos.json';
$padrao = produtosIniciais();

try {
    if ($metodo === 'GET') {
        $produtos = lerDados($arquivo, $padrao);
        if ($id !== '') {
            foreach ($produtos as $produto) {
                if ($produto['id'] === $id) {
                    responder($produto);
                }
            }
            responder(['error' => 'Produto não encontrado.'], 404);
        }

        responder($produtos);
    }

    if ($metodo === 'POST') {
        $produto = lerProduto();
        alterarDados($arquivo, $padrao, function (&$produtos) use ($produto) {
            foreach ($produtos as $item) {
                if ($item['id'] === $produto['id']) {
                    responder(['error' => 'Já existe um produto com esse identificador.'], 409);
                }
            }
            $produtos[] = $produto;
        });

        responder($produto, 201);
    }

    if ($metodo === 'PUT') {
        $produto = lerProduto();
        if ($id === '' || $produto['id'] !== $id) {
            responder(['error' => 'O identificador da URL e do produto precisam ser iguais.'], 400);
        }

        $encontrado = alterarDados($arquivo, $padrao, function (&$produtos) use ($produto) {
            foreach ($produtos as $indice => $item) {
                if ($item['id'] === $produto['id']) {
                    $produtos[$indice] = $produto;
                    return true;
                }
            }
            return false;
        });

        if (!$encontrado) {
            responder(['error' => 'Produto não encontrado.'], 404);
        }

        responder($produto);
    }

    if ($metodo === 'DELETE') {
        if ($id === '') {
            responder(['error' => 'Informe o identificador do produto.'], 400);
        }

        $encontrado = alterarDados($arquivo, $padrao, function (&$produtos) use ($id) {
            foreach ($produtos as $indice => $produto) {
                if ($produto['id'] === $id) {
                    array_splice($produtos, $indice, 1);
                    return true;
                }
            }
            return false;
        });

        if (!$encontrado) {
            responder(['error' => 'Produto não encontrado.'], 404);
        }

        responder(['message' => 'Produto excluído.']);
    }

    header('Allow: GET, POST, PUT, DELETE');
    responder(['error' => 'Método não permitido.'], 405);
} catch (Throwable $error) {
    error_log($error->getMessage());
    responder(['error' => 'Não foi possível acessar os arquivos de dados. Confira as permissões da pasta dados.'], 500);
}
