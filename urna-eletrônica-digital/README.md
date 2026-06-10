# Simulador de Urna Eletrônica

Este é um simulador de urna eletrônica desenvolvido com React, TypeScript, Tailwind CSS e Firebase.

## Como rodar o projeto localmente

### 1. Pré-requisitos
Certifique-se de ter instalado em sua máquina:
- [Node.js](https://nodejs.org/) (recomendado v18 ou superior)
- [NPM](https://www.npmjs.com/) (geralmente instalado com o Node)

### 2. Baixar o código
Exporte o código do Google AI Studio como um arquivo ZIP e extraia-o em uma pasta no seu computador.

### 3. Instalar Dependências
Abra o terminal (ou prompt de comando) na pasta do projeto e execute:
```bash
npm install
```

### 4. Configuração do Firebase (Opcional, mas Recomendado)
O projeto vem configurado com um banco de dados temporário do Google AI Studio. Para uso permanente, crie seu próprio projeto no [Firebase Console](https://console.firebase.google.com/):

1. Crie um novo projeto Firebase.
2. Ative o **Firestore Database** e o **Authentication** (habilite o provedor Google).
3. Adicione um App Web ao projeto.
4. Substitua o conteúdo do arquivo `src/firebase-applet-config.json` pelas credenciais do seu novo projeto.
5. No Firebase Console, em Authentication > Settings > Authorized Domains, adicione `localhost` se ainda não estiver lá.

### 5. Iniciar o Servidor de Desenvolvimento
No terminal, execute:
```bash
npm run dev
```
O Vite informará uma URL (geralmente `http://localhost:3000`). Abra essa URL no seu navegador.

### 6. Build para Produção
Para gerar os arquivos finais para hospedagem:
```bash
npm run build
```
Os arquivos serão gerados na pasta `dist/`.

## Tecnologias Utilizadas
- **React 18** + **Vite**
- **Tailwind CSS** (Estilização)
- **Lucide React** (Ícones)
- **Firebase** (Auth e Firestore)
- **Motion** (Animações)
- **Recharts** (Gráficos)
