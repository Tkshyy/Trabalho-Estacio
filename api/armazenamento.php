<?php
function pastaDeDados()
{
    $pasta = __DIR__ . '/../dados';

    if (!is_dir($pasta) && !mkdir($pasta, 0755, true) && !is_dir($pasta)) {
        throw new RuntimeException('Não foi possível criar a pasta de dados.');
    }

    return $pasta;
}

function codificarJson($dados)
{
    $json = json_encode(
        $dados,
        JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT
    );

    if ($json === false) {
        throw new RuntimeException('Não foi possível preparar os dados.');
    }

    return $json;
}

function abrirDados($nome, $padrao)
{
    $caminho = pastaDeDados() . '/' . $nome;
    $arquivo = fopen($caminho, 'c+');

    if ($arquivo === false) {
        throw new RuntimeException('Não foi possível abrir o arquivo de dados.');
    }
    if (!flock($arquivo, LOCK_EX)) {
        fclose($arquivo);
        throw new RuntimeException('Não foi possível bloquear o arquivo de dados.');
    }

    rewind($arquivo);
    $conteudo = stream_get_contents($arquivo);

    if ($conteudo === false) {
        flock($arquivo, LOCK_UN);
        fclose($arquivo);
        throw new RuntimeException('Não foi possível ler o arquivo de dados.');
    }

    if (trim($conteudo) === '') {
        $dados = $padrao;
        $json = codificarJson($dados);
        rewind($arquivo);
        if (!ftruncate($arquivo, 0) || fwrite($arquivo, $json) === false || !fflush($arquivo)) {
            flock($arquivo, LOCK_UN);
            fclose($arquivo);
            throw new RuntimeException('Não foi possível inicializar o arquivo de dados.');
        }
    } else {
        $dados = json_decode($conteudo, true);
        if (json_last_error() !== JSON_ERROR_NONE || !is_array($dados)) {
            flock($arquivo, LOCK_UN);
            fclose($arquivo);
            throw new RuntimeException('O arquivo de dados contém JSON inválido.');
        }
    }

    return [$arquivo, $dados];
}

function lerDados($nome, $padrao)
{
    list($arquivo, $dados) = abrirDados($nome, $padrao);
    flock($arquivo, LOCK_UN);
    fclose($arquivo);

    return $dados;
}

function alterarDados($nome, $padrao, $alterar)
{
    list($arquivo, $dados) = abrirDados($nome, $padrao);
    $resultado = $alterar($dados);
    $json = codificarJson($dados);

    rewind($arquivo);
    if (!ftruncate($arquivo, 0) || fwrite($arquivo, $json) === false || !fflush($arquivo)) {
        flock($arquivo, LOCK_UN);
        fclose($arquivo);
        throw new RuntimeException('Não foi possível salvar os dados.');
    }

    flock($arquivo, LOCK_UN);
    fclose($arquivo);

    return $resultado;
}

function produtosIniciais()
{
    return [
        [
            'id' => 'pasta-implastec',
            'name' => 'Pasta Térmica Branca IMPLASTEC 100g',
            'description' => 'Pasta térmica branca IMPLASTEC em pote de 100 g, indicada para ajudar na transferência de calor entre o processador e o dissipador.',
            'price' => 49.90,
            'stock' => 12,
            'image' => 'https://www.bringit.com.br/media/catalog/product/cache/74c1057f7991b4edb2bc7bdaa94de933/p/a/pasta_t_rmica_100g.jpg',
            'category' => 'pasta',
        ],
        [
            'id' => 'pasta-rise-mode',
            'name' => 'Pasta Térmica Rise Mode Silver Cold 5g',
            'description' => 'Pasta térmica Rise Mode Silver Cold, embalagem de 5 g, indicada para aplicação entre o processador e o dissipador.',
            'price' => 35.00,
            'stock' => 10,
            'image' => 'https://encrypted-tbn1.gstatic.com/shopping?q=tbn:ANd9GcTNnnScqSPZ2-ITFmWYShoYWcNf4tG8BpYlBZbsunYmbEVCYgrWT0pFiTuoXY_CR_gd1r6Zcv09hzfakCrkTQA7_DfThPuUCP9SAh2udA5vaf1TrWMRSZV3',
            'category' => 'pasta',
        ],
        [
            'id' => 'mouse-g305',
            'name' => 'Mouse Logitech G305',
            'description' => 'Mouse gamer sem fio Logitech G305 LIGHTSPEED, com sensor de até 12.000 DPI e seis botões.',
            'price' => 99.90,
            'stock' => 8,
            'image' => 'https://images.kabum.com.br/produtos/fotos/97092/mouse-gamer-sem-fio-logitech-g305-lightspeed-12000-dpi-6-botoes-preto-910-005281_1781726494_gg.jpg',
            'category' => 'mouse',
        ],
        [
            'id' => 'mouse-g502',
            'name' => 'Mouse Logitech G502',
            'description' => 'O Logitech G502 HERO é um mouse gamer com fio, sensor HERO de até 25.600 DPI e 11 botões programáveis.',
            'price' => 286.00,
            'stock' => 6,
            'image' => 'https://resource.logitechg.com/w_544,h_466,ar_7:6,c_pad,q_auto,f_auto,dpr_1.0/d_transparent.gif/content/dam/gaming/en/non-braid/hyjal-g502-hero/2025/g502-hero-mouse-top-angle-gallery-1.png',
            'category' => 'mouse',
        ],
        [
            'id' => 'teclado-x68',
            'name' => 'Teclado Attack Shark X68 MAX HE',
            'description' => 'Teclado gamer compacto com layout de 68 teclas, iluminação RGB e design que economiza espaço na mesa.',
            'price' => 499.99,
            'stock' => 5,
            'image' => 'https://cdn.awsli.com.br/2500x2500/1718/1718314/produto/393356301/untitled-6755z3yr5c.png',
            'category' => 'teclado',
        ],
        [
            'id' => 'mouse-attack-shark-x6',
            'name' => 'Mouse Attack Shark X6',
            'description' => 'Mouse gamer Attack Shark X6 leve, com sensor PixArt PAW3395 de até 26.000 DPI e conexão com fio, 2.4 GHz ou Bluetooth 5.2.',
            'price' => 179.00,
            'stock' => 5,
            'image' => 'https://images.kabum.com.br/produtos/fotos/904356/mouse-gamer-sem-fio-attack-shark-x6-red_1767967516_gg.jpg',
            'category' => 'mouse',
        ],
    ];
}
