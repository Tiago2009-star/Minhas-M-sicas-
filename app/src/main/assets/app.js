'use strict';
const $ = id => document.getElementById(id);
const ler = (k, padrao) => { try { return JSON.parse(localStorage.getItem(k)) ?? padrao; } catch { return padrao; } };
const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { aviso('Não foi possível guardar.'); } };

let favoritos = ler('favoritos', []);
let playlists = ler('playlists', {});
let resultados = [], fila = [], atual = -1;
let aba = 'pesquisa', aberta = null;   // playlist aberta
let player = null, pronto = false, erros = 0;

function aviso(t) { $('aviso').textContent = t; }

/* ---------- leitor ---------- */
window.onYouTubeIframeAPIReady = () => {
  player = new YT.Player('player', {
    width: '100%', height: '100%',
    playerVars: { playsinline: 1, rel: 0, fs: 0, origin: location.origin, widget_referrer: location.origin },
    events: {
      onReady: () => { pronto = true; if (atual >= 0) carregar(); },
      onStateChange: e => {
        $('tocar').textContent = e.data === YT.PlayerState.PLAYING ? '⏸' : '▶';
        if (e.data === YT.PlayerState.PLAYING) erros = 0;
        if (e.data === YT.PlayerState.ENDED) saltar(1);
      },
      onError: e => {
        aviso(`Este vídeo não pode ser reproduzido (erro ${e.data}).`);
        if (++erros < fila.length) saltar(1);
      }
    }
  });
};

function carregar() {
  const m = fila[atual];
  $('titulo').textContent = m.titulo;
  if (pronto) player.loadVideoById(m.id);
  desenhar();
}
function tocarDe(lista, i) { fila = lista.slice(); atual = i; erros = 0; aviso(''); carregar(); }
function saltar(d) {
  const i = atual + d;
  if (i >= 0 && i < fila.length) { atual = i; carregar(); }
}
window.pausar = () => { if (pronto) player.pauseVideo(); };

$('tocar').onclick = () => {
  if (!pronto || atual < 0) return;
  player.getPlayerState() === YT.PlayerState.PLAYING ? player.pauseVideo() : player.playVideo();
};
$('anterior').onclick = () => saltar(-1);
$('seguinte').onclick = () => saltar(1);

/* ---------- pesquisa ---------- */
const descodificar = t => new DOMParser().parseFromString(t, 'text/html').documentElement.textContent;

$('procurar').onsubmit = async e => {
  e.preventDefault();
  const q = $('texto').value.trim(), key = ler('chave', '');
  if (!q) return;
  if (!key) { aviso('Primeiro guarda a tua chave no separador Chave.'); return; }
  $('texto').blur();
  aviso('A procurar…');
  const params = new URLSearchParams({ part: 'snippet', type: 'video', videoCategoryId: '10',
    videoEmbeddable: 'true', maxResults: '25', q, key });
  try {
    const r = await fetch('https://www.googleapis.com/youtube/v3/search?' + params);
    const dados = await r.json();
    if (!r.ok) throw new Error(descodificar(dados.error?.message || 'Erro ' + r.status));
    resultados = dados.items.map(i => ({ id: i.id.videoId, titulo: descodificar(i.snippet.title),
      canal: descodificar(i.snippet.channelTitle), capa: i.snippet.thumbnails.default.url }));
    aviso(resultados.length ? '' : 'Sem resultados.');
    desenhar();
  } catch (err) { aviso('Pesquisa falhou: ' + err.message); }
};

$('definicoes').onsubmit = e => {
  e.preventDefault();
  gravar('chave', $('chave').value.trim());
  aviso('Chave guardada.');
};

/* ---------- favoritos e playlists ---------- */
function favorito(m) {
  const i = favoritos.findIndex(f => f.id === m.id);
  i < 0 ? favoritos.push(m) : favoritos.splice(i, 1);
  gravar('favoritos', favoritos);
  desenhar();
}
function juntar(m) {
  const nome = (prompt('Nome da playlist:', Object.keys(playlists)[0] || 'A minha playlist') || '').trim();
  if (!nome) return;
  if (!Object.hasOwn(playlists, nome)) playlists[nome] = [];
  if (!playlists[nome].some(x => x.id === m.id)) playlists[nome].push(m);
  gravar('playlists', playlists);
  aviso(`Adicionada a "${nome}".`);
  desenhar();
}

/* ---------- ecrã ---------- */
function botao(texto, rotulo, acao) {
  const b = document.createElement('button');
  b.textContent = texto; b.title = rotulo; b.setAttribute('aria-label', rotulo); b.onclick = acao;
  return b;
}
function linha(titulo, sub, abrir, capa) {
  const li = document.createElement('li');
  if (capa) { const img = document.createElement('img'); img.src = capa; img.alt = ''; li.append(img); }
  const info = document.createElement('div'); info.className = 'info'; info.onclick = abrir;
  const b = document.createElement('b'); b.textContent = titulo;
  const s = document.createElement('small'); s.textContent = sub;
  info.append(b, s); li.append(info);
  $('lista').append(li);
  return li;
}
function musicas(lista, remover) {
  lista.forEach((m, i) => {
    const li = linha(m.titulo, m.canal, () => aba === 'fila' ? (atual = i, carregar()) : tocarDe(lista, i), m.capa);
    if (fila[atual]?.id === m.id) li.classList.add('atual');
    const fav = favoritos.some(f => f.id === m.id);
    li.append(botao(fav ? '♥' : '♡', 'Favorito', () => favorito(m)));
    if (remover) li.append(botao('✕', 'Remover', () => remover(i)));
    else li.append(botao('＋', 'Juntar à playlist', () => juntar(m)));
  });
}
function desenhar() {
  $('lista').replaceChildren();
  $('procurar').hidden = aba !== 'pesquisa';
  $('definicoes').hidden = aba !== 'definicoes';
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('ativa', b.dataset.aba === aba));
  if (aba === 'pesquisa') musicas(resultados);
  if (aba === 'fila') musicas(fila);
  if (aba === 'favoritos') musicas(favoritos);
  if (aba === 'playlists') {
    if (aberta !== null) {
      linha('← ' + aberta, 'Voltar', () => { aberta = null; desenhar(); });
      musicas(playlists[aberta], i => { playlists[aberta].splice(i, 1); gravar('playlists', playlists); desenhar(); });
    } else {
      Object.keys(playlists).forEach(nome => {
        linha(nome, playlists[nome].length + ' música(s)', () => { aberta = nome; desenhar(); })
          .append(botao('✕', 'Apagar playlist', () => {
            if (!confirm(`Apagar "${nome}"?`)) return;
            delete playlists[nome]; gravar('playlists', playlists); desenhar();
          }));
      });
    }
  }
  if (!$('lista').children.length && !['pesquisa', 'definicoes'].includes(aba)) linha('Ainda não há nada aqui', '', null);
}
document.querySelectorAll('nav button').forEach(b => b.onclick = () => { aba = b.dataset.aba; aberta = null; aviso(''); desenhar(); });

if (!ler('chave', '')) aba = 'definicoes';
desenhar();
const api = document.createElement('script');
api.src = 'https://www.youtube.com/iframe_api';
api.onerror = () => aviso('Sem ligação ao YouTube. Verifica a internet e reabre a app.');
document.head.append(api);
