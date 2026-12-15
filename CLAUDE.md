# Regras deste projeto

- Site estático, sem build. Publica-se no GitHub Pages a partir da branch `main`, pasta raiz.
- A página não guarda nada: não usar localStorage, cookies, bases de dados nem analytics.
- Sem pedidos a outros sites: bibliotecas em `vendor/`, letras em `fonts/`. A Content-Security-Policy em `index.html` impõe isto; não a alargar.
- Nunca pôr no repositório dados pessoais, nem ficheiros .xlsx ou .json com grelhas preenchidas.
- Textos em português europeu, a tratar por "tu", sem marcar o género de quem lê.
- `excel.js` encontra os dados pelos títulos das colunas e pelo número da casa (1 a 64). Se mudares a exportação, muda também a importação e testa ida e volta.
- O ano está na constante `YEAR` em `app.js` e no título em `index.html`.
- As áreas começam em branco, como num modelo; sem nome, aparecem como "Área 1" a "Área 8".
- A data de início é um dia ("AAAA-MM-DD"). Grelhas antigas com só o mês ("AAAA-MM") continuam a ser aceites.
- `ideias.js` tem os temas, as ideias de hábitos, de objetivos e de áreas. A escolha é feita na página por palavras-chave; não ligar a nenhuma IA nem a outro site.
