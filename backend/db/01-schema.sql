SET NAMES utf8mb4;

CREATE TABLE settings (
    setting_key VARCHAR(50) PRIMARY KEY,
    setting_value JSON NOT NULL
) ENGINE=InnoDB;

CREATE TABLE users (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    email VARCHAR(190) NOT NULL UNIQUE,
    phone VARCHAR(30) NOT NULL DEFAULT '',
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('customer','admin') NOT NULL DEFAULT 'customer',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE login_attempts (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    email_digest CHAR(64) NOT NULL,
    ip_digest CHAR(64) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX(email_digest,created_at),
    INDEX(ip_digest,created_at)
) ENGINE=InnoDB;

CREATE TABLE products (
    id INT UNSIGNED PRIMARY KEY,
    category VARCHAR(100) NOT NULL,
    name VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    price_cents INT UNSIGNED NOT NULL,
    active TINYINT(1) NOT NULL DEFAULT 1,
    INDEX(category)
) ENGINE=InnoDB;

CREATE TABLE delivery_areas (
    id VARCHAR(60) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    fee_cents INT UNSIGNED NOT NULL,
    min_minutes INT UNSIGNED NOT NULL,
    max_minutes INT UNSIGNED NOT NULL,
    active TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB;

CREATE TABLE orders (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL,
    customer_name VARCHAR(120) NOT NULL,
    customer_phone VARCHAR(30) NOT NULL,
    fulfillment ENUM('delivery','pickup') NOT NULL,
    area_id VARCHAR(60) NULL,
    address VARCHAR(400) NULL,
    notes VARCHAR(1000) NOT NULL DEFAULT '',
    payment ENUM('pix','cash') NOT NULL,
    change_for_cents INT UNSIGNED NULL,
    payment_status ENUM('pending','confirmed') NOT NULL DEFAULT 'pending',
    status ENUM('received','preparing','ready','completed','cancelled') NOT NULL DEFAULT 'received',
    subtotal_cents INT UNSIGNED NOT NULL,
    fee_cents INT UNSIGNED NOT NULL,
    total_cents INT UNSIGNED NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    contains_alcohol TINYINT(1) NOT NULL DEFAULT 0,
    age_declared_at DATETIME NULL,
    age_verified_at DATETIME NULL,
    FOREIGN KEY(user_id) REFERENCES users(id),
    FOREIGN KEY(area_id) REFERENCES delivery_areas(id),
    INDEX(user_id,created_at)
) ENGINE=InnoDB;

CREATE TABLE order_items (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    order_id BIGINT UNSIGNED NOT NULL,
    product_id INT UNSIGNED NULL,
    product_name VARCHAR(200) NOT NULL,
    unit_price_cents INT UNSIGNED NOT NULL,
    quantity INT UNSIGNED NOT NULL,
    FOREIGN KEY(order_id) REFERENCES orders(id),
    FOREIGN KEY(product_id) REFERENCES products(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE order_events (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    order_id BIGINT UNSIGNED NOT NULL,
    actor_id BIGINT UNSIGNED NOT NULL,
    event VARCHAR(80) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(order_id) REFERENCES orders(id),
    FOREIGN KEY(actor_id) REFERENCES users(id)
) ENGINE=InnoDB;

-- Pizzas

INSERT INTO products (id,category,name,description,price_cents) VALUES
(1,'Pizzas','Pizza Artesanal de Carne de Panela com Cebola Caramelizada','Massa artesanal, molho caseiro de tomate, queijo mussarela, carne de panela desfiada PEDRAMOURA e cebola roxa caramelizada',5100);

INSERT INTO products (id,category,name,description,price_cents) VALUES
(2,'Pizzas','Pizza Artesanal de Calabresa','Massa artesanal, molho caseiro de tomate, queijo mussarela e calabresa temperada',4500);

INSERT INTO products (id,category,name,description,price_cents) VALUES
(3,'Pizzas','Pizza Artesanal de Frango Defumado com Alho Crocante','Massa artesanal, molho caseiro de tomate, queijo mussarela, peito de frango defumado e alho frito',2600);

INSERT INTO products (id,category,name,description,price_cents) VALUES
(4,'Pizzas','Pizza Artesanal de Tomate Seco e Rúcula','Massa artesanal, molho caseiro de tomate, queijo mussarela, tomate seco e rúcula',4800);

INSERT INTO products (id,category,name,description,price_cents) VALUES
(5,'Pizzas','Pizza Artesanal de Nozes, Queijo Brie e Mel','Massa artesanal, molho caseiro de queijos, queijo Brie, nozes picadas e um toque de mel',4700);

-- Paninis

INSERT INTO products (id,category,name,description,price_cents) VALUES
(6,'Paninis','Panini de Calabresa com Queijo Cheddar','Fina massa de pão, recheada com cubos de calabresa e queijo cheddar',3700);

INSERT INTO products (id,category,name,description,price_cents) VALUES
(7,'Paninis','Panini de Filé com Queijo Gorgonzola','Fina massa de pão, recheada com filé mignon, queijo colonial e queijo gorgonzola',5100);

INSERT INTO products (id,category,name,description,price_cents) VALUES
(8,'Paninis','Panini de Frango com Bacon','Fina massa de pão, recheada com frango em cubos, bacon frito e catupiry',3800);

-- Salgados

INSERT INTO products (id,category,name,description,price_cents) VALUES
(9,'Salgados','Baguete Integral Vegana (Brócolis)','Baguete integral com recheio de brócolis',1200);

INSERT INTO products (id,category,name,description,price_cents) VALUES
(10,'Salgados','Pastel Folhado Grande','Recheio de frango',1300);

INSERT INTO products (id,category,name,description,price_cents) VALUES
(11,'Salgados','Pastel Frito Médio','Carne ou milho e queijo (informe o sabor nas observações)',1200);

-- Petiscos e Tábuas

INSERT INTO products (id,category,name,description,price_cents) VALUES
(12,'Petiscos e Tábuas','Costelinha Rib’s com Fritas','Costelinha suína assada (450 g)* com molho barbecue, acompanhada de fritas (400 g)',7800);

INSERT INTO products (id,category,name,description,price_cents) VALUES
(13,'Petiscos e Tábuas','Petisco de Tilápia com Batata Rústica','Petisco de filé de tilápia assado (300 g)* com batata rústica (300 g)',6800);

INSERT INTO products (id,category,name,description,price_cents) VALUES
(14,'Petiscos e Tábuas','Tábua de Frios','Queijo, salaminho, azeitona, ovo de codorna, pepino e amendoim',6100);

INSERT INTO products (id,category,name,description,price_cents) VALUES
(15,'Petiscos e Tábuas','Tábua de Carnes e Polenta','Frango, gado (PEDRAMOURA), linguicinha suína defumada, polenta frita, pepino e ovo de codorna',8300);

INSERT INTO products (id,category,name,description,price_cents) VALUES
(16,'Petiscos e Tábuas','Tábua de Tapioca com Carne','Gado (PEDRAMOURA), dadinhos de tapioca, pepino, ovo de codorna, queijo mussarela e mel com pimenta',7900);

-- Porções

INSERT INTO products (id,category,name,description,price_cents) VALUES
(17,'Porções','Coxinhas de Frango','10 unidades',2700);

INSERT INTO products (id,category,name,description,price_cents) VALUES
(18,'Porções','Croquetes','15 unidades',2700);

INSERT INTO products (id,category,name,description,price_cents) VALUES
(19,'Porções','Dadinhos de Tapioca + Mel com Pimenta','15 unidades',3500);

INSERT INTO products (id,category,name,description,price_cents) VALUES
(20,'Porções','Batata Frita','500 g',2600);

INSERT INTO products (id,category,name,description,price_cents) VALUES
(21,'Porções','Pão de Queijo','10 unidades',2400);

INSERT INTO products (id,category,name,description,price_cents) VALUES
(22,'Porções','Pastéis Assados','Strogonoff, brócolis ou milho e queijo · 10 unidades (informe o sabor nas observações)',2600);

INSERT INTO products (id,category,name,description,price_cents) VALUES
(23,'Porções','Pastéis Simples Fritos','Carne · 10 unidades',2300);

INSERT INTO products (id,category,name,description,price_cents) VALUES
(24,'Porções','Polenta Palito','400 g',2200);

INSERT INTO products (id,category,name,description,price_cents) VALUES
(25,'Porções','Risólis Fritos','Frango ou presunto e queijo · 10 unidades (informe o sabor nas observações)',2300);

-- Doces

INSERT INTO products (id,category,name,description,price_cents) VALUES
(26,'Doces','Tortas Baixas Caseiras','Fatia · consulte os sabores do dia',1800);

INSERT INTO products (id,category,name,description,price_cents) VALUES
(27,'Doces','Tortas Baixas Caseiras (meia fatia)','Meia fatia · consulte os sabores do dia',1100);

-- Cafés

INSERT INTO products (id,category,name,description,price_cents) VALUES
(28,'Cafés','Café Passado Duplo','Café coado na hora',490);

INSERT INTO products (id,category,name,description,price_cents) VALUES
(29,'Cafés','Café Passado na Mesa','Café do Mercado',800);

INSERT INTO products (id,category,name,description,price_cents) VALUES
(30,'Cafés','Cappuccino','',1800);

INSERT INTO products (id,category,name,description,price_cents) VALUES
(31,'Cafés','Chocolate Quente','',1700);

INSERT INTO products (id,category,name,description,price_cents) VALUES
(32,'Cafés','Chá (sachê)','Sabor conforme disponibilidade',500);

-- Cervejas

INSERT INTO products (id,category,name,description,price_cents) VALUES
(33,'Cervejas','Heineken / Corona','330 ml',1200);

INSERT INTO products (id,category,name,description,price_cents) VALUES
(34,'Cervejas','Heineken Sem Álcool','330 ml',1200);

INSERT INTO products (id,category,name,description,price_cents) VALUES
(35,'Cervejas','Stella Pure Gold Sem Glúten','330 ml',1200);

-- Bebidas

INSERT INTO products (id,category,name,description,price_cents) VALUES
(36,'Bebidas','Água com ou sem gás','500 ml',500);

INSERT INTO products (id,category,name,description,price_cents) VALUES
(37,'Bebidas','Coca-Cola / Guaraná / Sprite / Tônica','350 ml',700);

INSERT INTO products (id,category,name,description,price_cents) VALUES
(38,'Bebidas','Chá Gelado Casa Madeira','Limão siciliano ou pêssego',1800);

INSERT INTO products (id,category,name,description,price_cents) VALUES
(39,'Bebidas','Energético','Monster ou Baly',1600);

INSERT INTO products (id,category,name,description,price_cents) VALUES
(40,'Bebidas','Soda Italiana','Limão siciliano ou frutas vermelhas',1100);

INSERT INTO products (id,category,name,description,price_cents) VALUES
(41,'Bebidas','Kombucha','Bebida fermentada e gaseificada, sem álcool',1800);

-- Vinhos Finos

INSERT INTO products (id,category,name,description,price_cents) VALUES
(42,'Vinhos Finos','Casa Valduga Arte — Blend Branco','Chardonnay / Moscato · 750 ml',6500);

INSERT INTO products (id,category,name,description,price_cents) VALUES
(43,'Vinhos Finos','Casa Valduga Arte — Blend Rosé','Gewürztraminer / Malbec · 750 ml',6500);

INSERT INTO products (id,category,name,description,price_cents) VALUES
(44,'Vinhos Finos','Casa Valduga Arte — Blend Fruité','Marselan / Malbec · 750 ml',6500);

INSERT INTO products (id,category,name,description,price_cents) VALUES
(45,'Vinhos Finos','Casa Valduga Arte — Blend Forza','Cabernet Sauvignon / Merlot · 750 ml',6500);

INSERT INTO products (id,category,name,description,price_cents) VALUES
(46,'Vinhos Finos','Casa Valduga Origem — Cabernet Sauvignon','750 ml',7900);

INSERT INTO products (id,category,name,description,price_cents) VALUES
(47,'Vinhos Finos','Miolo Seival — Tinto Tempranillo','750 ml',5700);

INSERT INTO products (id,category,name,description,price_cents) VALUES
(48,'Vinhos Finos','Miolo Seival — Branco Seco Sauvignon Blanc','750 ml',5700);

-- Vinhos Regionais

INSERT INTO products (id,category,name,description,price_cents) VALUES
(49,'Vinhos Regionais','Dallarosa — Branco Suave / Rosé Demi Sec / Tinto Suave','750 ml',2600);

INSERT INTO products (id,category,name,description,price_cents) VALUES
(50,'Vinhos Regionais','Dallarosa — Branco Seco Moscato','750 ml',2900);

INSERT INTO products (id,category,name,description,price_cents) VALUES
(51,'Vinhos Regionais','Dallarosa — Tinto Seco','Cabernet Sauvignon / Merlot · 750 ml',3400);

INSERT INTO products (id,category,name,description,price_cents) VALUES
(52,'Vinhos Regionais','Finger — Tinto Seco','Cabernet Sauvignon / Merlot · 750 ml',4200);

INSERT INTO products (id,category,name,description,price_cents) VALUES
(53,'Vinhos Regionais','Finger — Borgonha','750 ml',4200);

-- Espumantes

INSERT INTO products (id,category,name,description,price_cents) VALUES
(54,'Espumantes','Casa Valduga — Ponto Nero / Celebration','Brut · Branco ou Rosé · 750 ml',6700);

INSERT INTO products (id,category,name,description,price_cents) VALUES
(55,'Espumantes','Freixenet — Carta Nevada','Demi-Sec · 750 ml',9500);

INSERT INTO products (id,category,name,description,price_cents) VALUES
(56,'Espumantes','Federico (Argentino)','Brut · Rosé · 750 ml',7200);

INSERT INTO products (id,category,name,description,price_cents) VALUES
(57,'Espumantes','Miolo Seival','Brut · Branco ou Rosé · 750 ml',6800);

-- Espumantes Regionais

INSERT INTO products (id,category,name,description,price_cents) VALUES
(58,'Espumantes Regionais','Moscatel Finger','Branco ou Rosé · 750 ml',5900);

INSERT INTO products (id,category,name,description,price_cents) VALUES
(59,'Espumantes Regionais','Brut Dallarosa','Branco ou Rosé · 750 ml',6200);

-- Bairros e taxas de entrega

INSERT INTO delivery_areas
(id,name,fee_cents,min_minutes,max_minutes) VALUES
('centro','Centro',600,30,45);

INSERT INTO delivery_areas
(id,name,fee_cents,min_minutes,max_minutes) VALUES
('imocasa','Imocasa',800,35,50);

INSERT INTO delivery_areas
(id,name,fee_cents,min_minutes,max_minutes) VALUES
('grassmann','Grassmann',800,35,50);

INSERT INTO delivery_areas
(id,name,fee_cents,min_minutes,max_minutes) VALUES
('contestado','Contestado',1000,40,55);

INSERT INTO delivery_areas
(id,name,fee_cents,min_minutes,max_minutes) VALUES
('areia','Areia',1000,40,55);

INSERT INTO delivery_areas
(id,name,fee_cents,min_minutes,max_minutes) VALUES
('picadilly','Picadilly',1200,40,60);

INSERT INTO delivery_areas
(id,name,fee_cents,min_minutes,max_minutes) VALUES
('rolantinho','Rolantinho',1200,45,60);

INSERT INTO delivery_areas
(id,name,fee_cents,min_minutes,max_minutes) VALUES
('alto_rolantinho','Alto Rolantinho',1500,50,70);

-- Configurações do estabelecimento

INSERT INTO settings (setting_key, setting_value)
VALUES (
    'business',
    JSON_OBJECT(
        'name', 'Chalé da Borges',
        'tagline', 'bar • café • delivery',
        'about', 'Um espaço acolhedor para café, comida artesanal e encontros. Aqui, cada pedido é preparado com atenção aos detalhes.',
        'eta', '35–55 min',
        'whatsapp', '',
        'schedule', JSON_OBJECT(
            'days', JSON_ARRAY(3, 4, 5, 6),
            'open', '15:00',
            'close', '22:00'
        )
    )
);