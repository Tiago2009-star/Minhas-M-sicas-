# Minhas Músicas (Android + WebView)

## 1. Instalar no telemóvel
1. Instala o Android Studio no computador (gratuito).
2. Descompacta este zip e, no Android Studio, escolhe **Open** e a pasta `MinhasMusicas`.
3. Espera pela sincronização (precisa de internet; pode pedir para instalar o Android SDK 35).
4. No telemóvel, ativa as **Opções de programador** e a **Depuração USB**.
5. Liga o cabo USB e carrega em **Run** (▶).

## 2. Usar
Escreve o nome da música e carrega em **Procurar**. Abre a pesquisa do YouTube dentro
da app; toca num vídeo para o ouvir no leitor. Não é preciso chave de API.

## Limites
- O vídeo tem de ficar visível; a música para ao sair da app ou desligar o ecrã.
- Alguns vídeos não permitem reprodução fora do YouTube e são saltados.

## Antes de publicar na Play Store
- Escolhe o ID definitivo da app (`applicationId` em `app/build.gradle.kts`).
- Acrescenta política de privacidade e termos, e lê as políticas da YouTube API
  (incluem limites ao tempo que se podem guardar dados como títulos e capas).
