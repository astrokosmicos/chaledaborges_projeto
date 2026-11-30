# Chalé da Borges

Este projeto foi desenvolvido com o objetivo de criar um site para o
Chalé da Borges, facilitando a realização de pedidos pelos clientes
e auxiliando a proprietária na organização do estabelecimento.

O site possui um cardápio digital, um sistema de pedidos e uma área
administrativa, onde é possível gerenciar as principais informações
do estabelecimento.

## Funcionalidades

### Área do cliente

- Cadastro e login;
- Visualização do cardápio;
- Busca de produtos por nome e categoria;
- Adição e remoção de produtos do carrinho;
- Cálculo da taxa de entrega por bairro;
- Pedidos para entrega ou retirada no estabelecimento;
- Escolha da forma de pagamento (Pix ou dinheiro);
- Histórico de pedidos;
- Acompanhamento do status do pedido;
- Confirmação de maioridade para pedidos de bebidas alcoólicas.

### Área da dona

- Login administrativo;
- Cadastro e edição de produtos;
- Alteração da disponibilidade dos produtos;
- Gerenciamento dos bairros e taxas de entrega;
- Alteração dos horários de funcionamento;
- Visualização dos pedidos realizados;
- Atualização do status dos pedidos;
- Confirmação de pagamentos;
- Confirmação da verificação de maioridade;
- Relatórios de vendas;
- Exportação de relatórios em CSV.

## Tecnologias utilizadas

- HTML
- CSS
- JavaScript
- PHP
- MySQL
- Docker
- Caddy
- Git e GitHub

O HTML, CSS e JavaScript foram utilizados para desenvolver o
frontend do site. O PHP foi utilizado no backend, sendo responsável
pela comunicação com o banco de dados e pelo funcionamento das
principais operações do sistema.

O MySQL é utilizado para armazenar os dados dos clientes, produtos,
pedidos e demais informações do estabelecimento.

O Docker foi utilizado para facilitar a configuração e execução
do projeto.

## Organização do projeto

- `html/`: páginas do site;
- `js/`: arquivos JavaScript;
- `backend/`: arquivos responsáveis pelo backend;
- `backend/db/`: arquivos SQL do banco de dados;
- `backend/public/api.php`: API do sistema;
- `backend/src/bootstrap.php`: conexão com o banco de dados e
  funções utilizadas pelo backend;
- `style.css`: estilização das páginas;
- `compose.yaml`: configuração dos containers;
- `Caddyfile`: configuração do servidor;
- `.env.example`: exemplo das variáveis de ambiente.

## Como executar o projeto

Para executar o projeto, é necessário ter o Docker instalado
e em funcionamento no computador.

Primeiramente, clone o repositório:

```bash
git clone -b feat/backend-php https://github.com/astrokosmicos/chaledaborges_projeto.git
```

Entre na pasta do projeto:

```bash
cd chaledaborges_projeto
```

Crie o arquivo `.env` utilizando o `.env.example` como base.

No PowerShell:

```powershell
Copy-Item .env.example .env
```

Configure o endereço como localhost e defina as senhas do
banco de dados no arquivo `.env`.

Após realizar as configurações, execute:

```bash
docker compose up -d --build
```

Para verificar se os containers estão funcionando:

```bash
docker compose ps
```

Depois, basta acessar o endereço abaixo pelo navegador:

https://localhost/html/index.html

Caso apareça um aviso relacionado ao certificado HTTPS local,
pode ser necessário configurar a confiança no certificado do Caddy.

## Área administrativa

A área administrativa pode ser acessada pelo endereço:

https://localhost/html/admin.html

Para utilizar essa área, é necessário cadastrar uma conta
e definir sua permissão como administradora no banco de dados.

## Segurança

Durante o desenvolvimento do backend, foram implementadas
algumas medidas de segurança, como:

- Criptografia de senhas por meio de hash;
- Controle de acesso à área administrativa;
- Validação dos dados enviados pelos usuários;
- Proteção contra SQL Injection;
- Proteção das sessões dos usuários;
- Proteção dos arquivos que possuem informações privadas;
- Utilização de HTTPS.

## Melhorias futuras

- Hospedagem do site;
- Integração com uma impressora de pedidos;
- Automatização dos backups;
- Melhorias na segurança e na interface do sistema.

## Considerações finais

O projeto foi desenvolvido buscando facilitar tanto a realização
dos pedidos pelos clientes quanto o gerenciamento do estabelecimento
pela proprietária.

Atualmente, o sistema funciona em ambiente local, utilizando
Docker, e possui uma interface adaptada para computadores
e dispositivos móveis.