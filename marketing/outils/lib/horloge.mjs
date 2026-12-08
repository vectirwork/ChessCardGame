// Horloge pilotée des rushes : adaptation de horlogeBanc (test/sorts.mjs), injectée par page.addInitScript avant les
// scripts du site. Rien n'est changé dans src/ : on remplace seulement, dans la page, les sources de temps du navigateur.
//
// - Hasard semé (mulberry32, `graine`) : Math.random du fil principal (main de l'accueil, particules, secousse,
//   identifiants de three.js). Le Worker de l'IA n'est pas touché ici : jeu.mjs (nouvelleVue) sème son hasard à part.
// - Temps piloté : performance.now, Date.now (gsap lit Date.now ; pendules et compte à rebours du choix aussi),
//   requestAnimationFrame, setTimeout/setInterval (et leurs clear*) suivent `__t`, qui n'avance que par `__step(ms)` :
//   minuteries échues dans l'ordre, puis les images demandées, puis 8 allers-retours de messages (rendus de React),
//   puis chaque animation CSS ou Web Animations (sur la ligne du temps du document seulement : les animations liées au
//   défilement, ScrollTimeline, sont laissées au navigateur) est arrêtée à son âge sur l'horloge pilotée.
//   `new Date()` sans argument reste à l'heure réelle (problème du jour, dates affichées).
// - Sons : le site synthétise tous ses sons (src/client/sound.ts : oscillateurs et bruit filtré). Chaque appel de
//   OscillatorNode.start est relevé avec sa forme d'onde et sa fréquence de départ ; les oscillateurs lancés dans la
//   même tâche forment un son, reconnu par sa signature (voir classerSon dans rush.mjs). `__sons` : [{ t, osc }].
// - Réseau et IA : `__wsIn` compte les messages reçus par les WebSocket (socket.io), `__wsMaj` les mises à jour de
//   partie (game:update) parmi eux, `__workerOut` et `__workerIn` les messages envoyés au Worker de l'IA et reçus de
//   lui (l'IA réfléchit tant que out > in).
// - L'horloge pilotée ne dépasse jamais le temps réel écoulé depuis le chargement (voir __step).
export function horlogeRush({ graine, t0 }) {
  let a = graine >>> 0;
  Math.random = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  window.__horlogeBanc = true;
  window.__t = 0;
  window.__frames = 0;
  const queue = [];
  let rafId = 0;
  window.requestAnimationFrame = cb => {
    queue.push({ id: ++rafId, cb });
    return rafId;
  };
  window.cancelAnimationFrame = id => {
    const i = queue.findIndex(q => q.id === id);
    if (i >= 0) queue.splice(i, 1);
  };
  performance.now = () => window.__t;
  const realDateNow = Date.now.bind(Date);
  const base = t0 ?? realDateNow();
  Date.now = () => Math.floor(base + window.__t);

  const realSetTimeout = window.setTimeout.bind(window);
  const timers = new Map();
  let nextId = 1;
  const add = (fn, ms, args, every) => {
    const id = nextId++;
    const delay = Math.max(every ? 1 : 0, Number(ms) || 0);
    timers.set(id, { at: window.__t + delay, every: every ? delay : 0, fn: typeof fn === 'function' ? () => fn(...args) : () => {} });
    return id;
  };
  window.setTimeout = (fn, ms = 0, ...args) => add(fn, ms, args, false);
  window.setInterval = (fn, ms = 0, ...args) => add(fn, ms, args, true);
  window.clearTimeout = id => void timers.delete(id);
  window.clearInterval = id => void timers.delete(id);

  const born = new WeakMap();
  const tour = () =>
    new Promise(resolve => {
      const c = new MessageChannel();
      c.port1.onmessage = () => resolve();
      c.port2.postMessage(0);
    });
  // L'horloge pilotée ne dépasse jamais le temps réel écoulé depuis le chargement : le délai de ping d'engine.io
  // (socket.io, minuterie pilotée de pingInterval + pingTimeout) ne peut donc pas échoir avant le ping suivant du
  // serveur, qui arrive en temps réel. Pendant les captures, l'horloge pilotée est de toute façon bien plus lente.
  const realStart = realDateNow();
  window.__step = async ms => {
    const target = window.__t + ms;
    for (let wait = target - (realDateNow() - realStart); wait > 0; wait = target - (realDateNow() - realStart)) {
      await new Promise(r => realSetTimeout(r, Math.min(wait, 250)));
    }
    for (let guard = 0; guard < 10000; guard++) {
      let id = 0;
      let due = Infinity;
      for (const [k, t] of timers) if (t.at <= target && t.at < due) [id, due] = [k, t.at];
      if (!id) break;
      const t = timers.get(id);
      if (t.every) t.at += t.every;
      else timers.delete(id);
      window.__t = Math.max(window.__t, due);
      try {
        t.fn();
      } catch (err) {
        console.error(err);
      }
    }
    window.__t = target;
    const run = queue.splice(0);
    window.__frames += run.length;
    for (const { cb } of run) {
      try {
        cb(window.__t);
      } catch (err) {
        console.error(err);
      }
    }
    for (let i = 0; i < 8; i++) await tour();
    for (const an of document.getAnimations()) {
      if (an.timeline !== document.timeline) continue;
      if (!born.has(an)) born.set(an, window.__t);
      try {
        an.pause();
        an.currentTime = window.__t - born.get(an);
      } catch {
        // animation retirée entre-temps
      }
    }
  };
  window.__pending = () => queue.length;
  window.__timers = () => timers.size;

  // --- Sons -------------------------------------------------------------------------------------------------------
  window.__sons = [];
  const first = new WeakMap();
  const svat = AudioParam.prototype.setValueAtTime;
  AudioParam.prototype.setValueAtTime = function (v, when) {
    if (!first.has(this)) first.set(this, v);
    return svat.call(this, v, when);
  };
  let groupe = null;
  const ostart = OscillatorNode.prototype.start;
  OscillatorNode.prototype.start = function (...args) {
    if (!groupe) {
      groupe = { t: window.__t, osc: [] };
      const g = groupe;
      queueMicrotask(() => {
        window.__sons.push(g);
        groupe = null;
      });
    }
    groupe.osc.push([this.type, Math.round((first.get(this.frequency) ?? this.frequency.value) * 100) / 100]);
    return ostart.apply(this, args);
  };

  // --- Réseau (socket.io) et Worker de l'IA ------------------------------------------------------------------------
  window.__wsIn = 0;
  window.__wsMaj = 0;
  const WS = window.WebSocket;
  window.WebSocket = class extends WS {
    constructor(...args) {
      super(...args);
      this.addEventListener('message', e => {
        window.__wsIn++;
        if (typeof e.data === 'string' && e.data.startsWith('42["game:update"')) window.__wsMaj++;
      });
    }
  };
  window.__workerOut = 0;
  window.__workerIn = 0;
  const W = window.Worker;
  if (W) {
    window.Worker = class extends W {
      constructor(...args) {
        super(...args);
        this.addEventListener('message', () => window.__workerIn++);
      }
      postMessage(...args) {
        window.__workerOut++;
        return super.postMessage(...args);
      }
    };
  }
}
