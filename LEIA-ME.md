# Minhas Músicas (Android + WebView)

## 1. Instalar no telemóvel
1. Instala o Android Studio no computador (gratuito).
2. Descompacta este zip e, no Android Studio, escolhe **Open** e a pasta `MinhasMusicas`.
3. Espera pela sincronização (precisa de internet; pode pedir para instalar o Android SDK 35).
4. No telemóvel, ativa as **Opções de programador** e a **Depuração USB**.
5. Liga o cabo USB e carrega em **Run** (▶).

## 2. Criar a chave do YouTube
1. Entra em https://console.cloud.google.com e cria um projeto.
2. Em "APIs e serviços", ativa a **YouTube Data API v3**.
3. Em "Credenciais", cria uma **chave de API**.
4. Restringe a chave à YouTube Data API v3. Não uses a restrição "apps Android":
   a pesquisa é feita pela página web e seria recusada.
5. Na app, cola a chave no separador **Chave**.

## Limites
- Cerca de 100 pesquisas por dia na quota gratuita.
- O vídeo tem de ficar visível; a música para ao sair da app ou desligar o ecrã.
- Alguns vídeos não permitem reprodução fora do YouTube e são saltados.

## Antes de publicar na Play Store
- Escolhe o ID definitivo da app (`applicationId` em `app/build.gradle.kts`).
- Não metas a tua chave no código.
- Acrescenta política de privacidade e termos, e lê as políticas da YouTube API
  (incluem limites ao tempo que se podem guardar dados como títulos e capas).
