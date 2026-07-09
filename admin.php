<?php
session_start();
$password = 'admin123';
$dataFile = 'data.json';

// Проверка пароля
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['password'])) {
    if ($_POST['password'] === $password) {
        $_SESSION['admin'] = true;
    } else {
        $error = 'Неверный пароль!';
    }
}

// Выход
if (isset($_GET['logout'])) {
    session_destroy();
    header('Location: admin.php');
    exit;
}

// Сохранение данных
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['save'])) {
    $data = json_decode(file_get_contents($dataFile), true);
    
    foreach ($_POST['products'] as $id => $productData) {
        foreach ($data['products'] as &$product) {
            if ($product['id'] == $id) {
                $product['price'] = intval($productData['price']);
                $product['oldPrice'] = !empty($productData['oldPrice']) ? intval($productData['oldPrice']) : null;
                $product['inStock'] = isset($productData['inStock']);
                $product['hit'] = isset($productData['hit']);
                break;
            }
        }
    }
    
    $data['sale']['active'] = isset($_POST['sale_active']);
    $data['sale']['text'] = $_POST['sale_text'];
    $data['sale']['date'] = $_POST['sale_date'];
    
    file_put_contents($dataFile, json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
    $saved = true;
}

// Загрузка данных
$data = json_decode(file_get_contents($dataFile), true);
$products = $data['products'];
$sale = $data['sale'];

// Проверка авторизации
$isAdmin = isset($_SESSION['admin']) && $_SESSION['admin'] === true;
?>

<!DOCTYPE html>
<html lang="ru">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Админ-панель — Муравей</title>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0-beta3/css/all.min.css">
    <link href="https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,400;14..32,600;14..32,700;14..32,800&display=swap" rel="stylesheet">
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: 'Inter', sans-serif;
            background: #f5f0e8;
            color: #1e2a3a;
            padding: 2rem 5%;
        }
        .container {
            max-width: 1000px;
            margin: 0 auto;
            background: white;
            border-radius: 32px;
            padding: 2.5rem;
            box-shadow: 0 4px 24px rgba(0,0,0,0.06);
        }
        h1 {
            font-size: 2rem;
            font-weight: 800;
            margin-bottom: 0.5rem;
            color: #1e2a3a;
        }
        h1 span { color: #e8a838; }
        .subtitle {
            color: #7a7a7a;
            margin-bottom: 2rem;
            font-size: 0.95rem;
        }
        .login-box {
            max-width: 400px;
            margin: 2rem auto;
            padding: 2rem;
            background: #fdfaf5;
            border-radius: 24px;
            border: 1px solid #f0ebe0;
            text-align: center;
        }
        .login-box input {
            width: 100%;
            padding: 12px 16px;
            border-radius: 60px;
            border: 1px solid #e8e0d0;
            font-size: 1rem;
            margin: 8px 0 16px;
            outline: none;
        }
        .login-box input:focus { border-color: #e8a838; }
        .login-box button {
            background: #1e2a3a;
            color: white;
            border: none;
            padding: 12px 40px;
            border-radius: 60px;
            font-weight: 700;
            font-size: 1rem;
            cursor: pointer;
            transition: 0.2s;
        }
        .login-box button:hover {
            background: #e8a838;
            transform: scale(1.02);
        }
        .error {
            color: #b05040;
            font-size: 0.9rem;
            margin-top: 8px;
        }
        .success {
            color: #4a8a3a;
            font-size: 0.9rem;
            margin-top: 8px;
        }
        .hidden { display: none; }
        .admin-panel { display: <?= $isAdmin ? 'block' : 'none' ?>; }
        .login-box { display: <?= $isAdmin ? 'none' : 'block' ?>; }

        .section {
            margin-bottom: 2.5rem;
            padding-bottom: 2rem;
            border-bottom: 1px solid #f0ebe0;
        }
        .section h2 {
            font-size: 1.3rem;
            font-weight: 700;
            margin-bottom: 1rem;
            display: flex;
            align-items: center;
            gap: 10px;
        }
        .section h2 i { color: #e8a838; }

        .product-row {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 12px;
            padding: 12px 16px;
            background: #fdfaf5;
            border-radius: 16px;
            margin-bottom: 10px;
            border: 1px solid #f5f0e5;
        }
        .product-row .p-name {
            font-weight: 600;
            min-width: 150px;
            flex: 1;
        }
        .product-row .p-brand {
            color: #7a7a7a;
            font-size: 0.8rem;
            min-width: 70px;
        }
        .product-row input[type="number"] {
            width: 80px;
            padding: 6px 10px;
            border-radius: 30px;
            border: 1px solid #e8e0d0;
            font-size: 0.9rem;
            text-align: center;
        }
        .product-row input[type="text"] {
            width: 100px;
            padding: 6px 10px;
            border-radius: 30px;
            border: 1px solid #e8e0d0;
            font-size: 0.9rem;
            text-align: center;
        }
        .product-row .toggle {
            display: flex;
            align-items: center;
            gap: 6px;
            font-size: 0.8rem;
            color: #7a7a7a;
        }
        .product-row .toggle input[type="checkbox"] {
            width: 40px;
            height: 22px;
            appearance: none;
            background: #d0d0d0;
            border-radius: 30px;
            position: relative;
            cursor: pointer;
            transition: 0.2s;
            flex-shrink: 0;
        }
        .product-row .toggle input[type="checkbox"]:checked {
            background: #4a8a3a;
        }
        .product-row .toggle input[type="checkbox"]::after {
            content: '';
            position: absolute;
            top: 2px;
            left: 2px;
            width: 18px;
            height: 18px;
            background: white;
            border-radius: 50%;
            transition: 0.2s;
        }
        .product-row .toggle input[type="checkbox"]:checked::after {
            left: 20px;
        }
        .product-row .toggle .label.on { color: #4a8a3a; font-weight: 600; }
        .product-row .toggle .label.off { color: #b05040; font-weight: 600; }

        .sale-settings {
            display: flex;
            flex-wrap: wrap;
            gap: 20px;
            align-items: center;
        }
        .sale-settings label {
            display: flex;
            align-items: center;
            gap: 8px;
            font-weight: 600;
        }
        .sale-settings input[type="text"],
        .sale-settings input[type="date"] {
            padding: 8px 14px;
            border-radius: 30px;
            border: 1px solid #e8e0d0;
            font-size: 0.9rem;
        }
        .sale-settings input[type="checkbox"] {
            width: 40px;
            height: 22px;
            appearance: none;
            background: #d0d0d0;
            border-radius: 30px;
            position: relative;
            cursor: pointer;
            transition: 0.2s;
            flex-shrink: 0;
        }
        .sale-settings input[type="checkbox"]:checked {
            background: #4a8a3a;
        }
        .sale-settings input[type="checkbox"]::after {
            content: '';
            position: absolute;
            top: 2px;
            left: 2px;
            width: 18px;
            height: 18px;
            background: white;
            border-radius: 50%;
            transition: 0.2s;
        }
        .sale-settings input[type="checkbox"]:checked::after {
            left: 20px;
        }

        .btn-save {
            background: #e8a838;
            color: white;
            border: none;
            padding: 12px 40px;
            border-radius: 60px;
            font-weight: 700;
            font-size: 1rem;
            cursor: pointer;
            transition: 0.2s;
            margin-top: 1rem;
        }
        .btn-save:hover {
            background: #1e2a3a;
            transform: scale(1.02);
        }
        .btn-save i { margin-right: 8px; }

        .logout-btn {
            background: none;
            border: none;
            color: #b05040;
            cursor: pointer;
            font-weight: 600;
            font-size: 0.9rem;
            margin-left: 20px;
        }
        .logout-btn:hover { text-decoration: underline; }

        @media (max-width: 700px) {
            .product-row { flex-direction: column; align-items: stretch; }
            .product-row .p-name { min-width: auto; }
            .product-row input[type="number"] { width: 100%; }
            .product-row input[type="text"] { width: 100%; }
            .sale-settings { flex-direction: column; align-items: stretch; }
            .container { padding: 1.5rem; }
        }
    </style>
</head>
<body>
<div class="container">
    <h1>🐜 <span>Админ-панель</span></h1>
    <div class="subtitle">Управление сайтом «Муравей — Монтаж кондиционеров»</div>

    <!-- ВХОД -->
    <div class="login-box" id="loginBox">
        <i class="fas fa-lock" style="font-size:2rem; color:#e8a838;"></i>
        <h3 style="margin:8px 0;">Вход в админ-панель</h3>
        <p style="color:#7a7a7a; font-size:0.85rem;">Введите пароль для доступа</p>
        <form method="POST">
            <input type="password" name="password" placeholder="Пароль">
            <button type="submit">Войти</button>
            <?php if (isset($error)): ?>
                <div class="error"><?= $error ?></div>
            <?php endif; ?>
        </form>
        <div style="margin-top:16px; font-size:0.75rem; color:#b0a898;">Пароль по умолчанию: <strong>admin123</strong></div>
    </div>

    <!-- АДМИН-ПАНЕЛЬ -->
    <div class="admin-panel" id="adminPanel">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; margin-bottom:1.5rem;">
            <span style="color:#4a8a3a;"><i class="fas fa-check-circle"></i> Вы вошли как администратор</span>
            <a href="?logout=1" class="logout-btn"><i class="fas fa-sign-out-alt"></i> Выйти</a>
        </div>

        <?php if (isset($saved)): ?>
            <div class="success"><i class="fas fa-check-circle"></i> ✅ Данные успешно сохранены!</div>
        <?php endif; ?>

        <form method="POST">
            <input type="hidden" name="save" value="1">

            <!-- ТОВАРЫ -->
            <div class="section">
                <h2><i class="fas fa-box"></i> Управление товарами</h2>
                <?php foreach ($products as $index => $product): ?>
                <div class="product-row">
                    <span class="p-name"><?= htmlspecialchars($product['name']) ?></span>
                    <span class="p-brand"><?= htmlspecialchars($product['brand']) ?></span>
                    <input type="number" name="products[<?= $product['id'] ?>][price]" value="<?= $product['price'] ?>" step="100">
                    <input type="text" name="products[<?= $product['id'] ?>][oldPrice]" value="<?= $product['oldPrice'] ?>" placeholder="Старая цена">
                    <div class="toggle">
                        <span class="label <?= $product['inStock'] ? 'on' : 'off' ?>"><?= $product['inStock'] ? '✅ В наличии' : '❌ Нет' ?></span>
                        <input type="checkbox" name="products[<?= $product['id'] ?>][inStock]" <?= $product['inStock'] ? 'checked' : '' ?>>
                    </div>
                    <div class="toggle">
                        <span class="label <?= $product['hit'] ? 'on' : 'off' ?>">🔥 Хит</span>
                        <input type="checkbox" name="products[<?= $product['id'] ?>][hit]" <?= $product['hit'] ? 'checked' : '' ?>>
                    </div>
                </div>
                <?php endforeach; ?>
            </div>

            <!-- АКЦИЯ -->
            <div class="section">
                <h2><i class="fas fa-tags"></i> Настройка акции</h2>
                <div class="sale-settings">
                    <label>
                        <span>Акция активна</span>
                        <input type="checkbox" name="sale_active" <?= $sale['active'] ? 'checked' : '' ?>>
                    </label>
                    <label>
                        <span>Текст акции</span>
                        <input type="text" name="sale_text" value="<?= htmlspecialchars($sale['text']) ?>">
                    </label>
                    <label>
                        <span>Дата окончания</span>
                        <input type="date" name="sale_date" value="<?= htmlspecialchars($sale['date']) ?>">
                    </label>
                </div>
            </div>

            <button type="submit" class="btn-save"><i class="fas fa-save"></i> Сохранить все изменения</button>
        </form>
        <p style="margin-top:12px; color:#7a7a7a; font-size:0.85rem;">
            <i class="fas fa-info-circle"></i> После сохранения данные записываются в файл <strong>data.json</strong>, и сайт обновляется автоматически.
        </p>
    </div>
</div>
</body>
</html>