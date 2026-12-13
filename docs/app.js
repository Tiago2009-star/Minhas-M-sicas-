'use strict';
const $ = id => document.getElementById(id);
const ler = (k, padrao) => { try { return JSON.parse(localStorage.getItem(k)) ?? padrao; } catch { return padrao; } };
const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { aviso('Não foi possível guardar.'); } };

let favoritos = ler('favoritos', []);
let playlists = ler('playlists', {});
let recentes = ler('recentes', []),
     fila = [], atual = -1;
let aba = 'pesquisa', aberta = null;   // playlist aberta
let player = null, pronto = false, erros = 0;
let ordem = [], aleatorio = false, repetir = 0;   // repetir: 0 não, 1 fila, 2 música
let sono = null;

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
        if (e.data === YT.PlayerState.PLAYING) { erros = 0; dados(); }
        if (e.data === YT.PlayerState.ENDED) {
          if (repetir === 2) { player.seekTo(0, true); player.playVideo(); } else saltar(1);
        }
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
  $('canal').textContent = m.canal;
  if (pronto) player.loadVideoById(m.id);
  desenhar();
}
function baralhar() {
  const m = fila[atual], resto = fila.filter((_, i) => i !== atual);
  for (let i = resto.length - 1; i > 0; i--) {
    const k = Math.floor(Math.random() * (i + 1));
    [resto[i], resto[k]] = [resto[k], resto[i]];
  }
  fila = [m, ...resto]; atual = 0;
}
function tocarDe(lista, i) {
  fila = lista.slice(); ordem = lista.slice(); atual = i; erros = 0; aviso('');
  if (aleatorio) baralhar();
  carregar();
}
function saltar(d) {
  let i = atual + d;
  if (repetir && fila.length) i = (i + fila.length) % fila.length;
  if (i >= 0 && i < fila.length) { atual = i; carregar(); }
}
window.pausar = () => { if (pronto) player.pauseVideo(); };

$('tocar').onclick = () => {
  if (!pronto || atual < 0) return;
  if (player.getPlayerState() === YT.PlayerState.PLAYING) player.pauseVideo();
  else player.playVideo();
};
$('aleatorio').onclick = () => {
  aleatorio = !aleatorio;
  $('aleatorio').classList.toggle('ligado', aleatorio);
  if (atual < 0) return;
  if (aleatorio) baralhar();
  else { const id = fila[atual].id; fila = ordem.slice(); atual = fila.findIndex(x => x.id === id); }
  desenhar();
};
$('repetir').onclick = () => {
  repetir = (repetir + 1) % 3;
  $('repetir').classList.toggle('ligado', repetir > 0);
  $('repetir').textContent = repetir === 2 ? '🔂' : '🔁';
  aviso(['Repetição desligada.', 'A repetir a fila.', 'A repetir esta música.'][repetir]);
};

/* ---------- progresso ---------- */
const tempo = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
let aArrastar = false;
setInterval(() => {
  if (!pronto || atual < 0 || aArrastar) return;
  const d = player.getDuration() || 0, t = player.getCurrentTime() || 0;
  $('agora').textContent = tempo(t); $('total').textContent = tempo(d);
  $('barra').value = d ? Math.round(t / d * 1000) : 0;
}, 500);
$('barra').oninput = () => { aArrastar = true; };
$('barra').onchange = () => {
  aArrastar = false;
  if (pronto && atual >= 0) player.seekTo($('barra').value / 1000 * player.getDuration(), true);
};

/* ---------- temporizador ---------- */
$('minutos').onchange = () => {
  clearTimeout(sono);
  const min = Number($('minutos').value);
  if (!min) return aviso('Temporizador desligado.');
  aviso(`A música para daqui a ${min} minutos.`);
  sono = setTimeout(() => {
    window.pausar(); $('minutos').value = '0';
    aviso('Temporizador terminado.');
  }, min * 60000);
};
$('anterior').onclick = () => saltar(-1);
$('seguinte').onclick = () => saltar(1);

/* ---------- pesquisa ---------- */
// Um link toca logo; um nome abre a pesquisa do YouTube noutro separador.
function idDoLink(texto) {
  try {
    const u = new URL(/^https?:/.test(texto) ? texto : 'https://' + texto);
    const casa = u.hostname.replace(/^(www|m|music)\./, '');
    let id = null;
    if (casa === 'youtu.be') id = u.pathname.slice(1);
    else if (casa === 'youtube.com') id = u.searchParams.get('v') || u.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1];
    return /^[\w-]{11}$/.test(id || '') ? id : null;
  } catch { return null; }
}
$('procurar').onsubmit = e => {
  e.preventDefault();
  const texto = $('texto').value.trim();
  if (!texto) return;
  const id = idDoLink(texto);
  if (id) { $('texto').value = ''; $('texto').blur(); window.adicionar(id); }
  else window.open('https://www.youtube.com/results?search_query=' + encodeURIComponent(texto), '_blank', 'noopener');
};

window.adicionar = id => {
  const m = recentes.find(x => x.id === id) || favoritos.find(x => x.id === id) ||
    { id, titulo: 'A carregar…', canal: '', capa: `https://i.ytimg.com/vi/${id}/default.jpg` };
  recentes = [m, ...recentes.filter(x => x.id !== id)].slice(0, 50);
  gravar('recentes', recentes);
  aba = 'pesquisa';
  tocarDe(recentes, 0);
};

// O título e o canal vêm do leitor.
function dados() {
  const m = fila[atual], d = player.getVideoData();
  if (!m || d.video_id !== m.id || !d.title || m.titulo === d.title) return;
  const listas = [fila, recentes, favoritos, ...Object.values(playlists)];
  listas.forEach(l => l.filter(x => x.id === m.id).forEach(x => { x.titulo = d.title; x.canal = d.author; }));
  gravar('recentes', recentes); gravar('favoritos', favoritos); gravar('playlists', playlists);
  $('titulo').textContent = d.title;
  $('canal').textContent = d.author;
  desenhar();
}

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
  $('cabecalho').textContent = { pesquisa: recentes.length ? 'Ouvidas recentemente' : 'Procura uma música para começar',
    fila: 'Fila', favoritos: 'Músicas favoritas', playlists: 'As tuas playlists' }[aba];
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('ativa', b.dataset.aba === aba));
  if (aba === 'pesquisa') musicas(recentes);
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
  if (!$('lista').children.length && aba !== 'pesquisa') linha('Ainda não há nada aqui', '', null);
}
document.querySelectorAll('nav button').forEach(b => b.onclick = () => { aba = b.dataset.aba; aberta = null; aviso(''); desenhar(); });

desenhar();
const api = document.createElement('script');
api.src = 'https://www.youtube.com/iframe_api';
api.onerror = () => aviso('Sem ligação ao YouTube. Verifica a internet e reabre a app.');
document.head.append(api);
