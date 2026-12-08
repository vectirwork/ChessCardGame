// Enregistreur d'un rush : une page pilotée par horlogeRush (./horloge.mjs) est avancée image par image (1000/30 ms),
// chaque image est capturée en JPEG (qualité 95) et envoyée en flux à ffmpeg (image2pipe), qui écrit un MP4 H.264
// quasi sans perte (crf 12, preset slow, yuv420p, BT.709), sans audio. Aucune image n'est gardée sur le disque.
//
// À côté de <nom>.mp4, <nom>.json : durée, fps, taille, et les événements horodatés en secondes depuis le début du rush :
//   touch {t, x, y}      toucher fait par le script (x, y en pixels de la vidéo) ;
//   sound {t, kind, …}   son réellement joué par le site à cet instant (relevé dans la page, voir horloge.mjs) ;
//   move {t, san}        coup joué (notation française du site) ;
//   cast {t, card}       carte lancée ;
//   mark {t, label}      repère libre (« explosion », « mat »…).
// Un événement relevé pendant un pas de l'horloge est daté de l'image qui suit ce pas (celle qui montre son effet).
// Les temps morts (réponse de l'IA, réseau) sont coupés : `attendre` et `avancer` n'ajoutent aucune image.
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

export const FPS = 30;
export const PAS = 1000 / FPS;
const sleep = ms => new Promise(r => setTimeout(r, ms));

/**
 * Reconnaît un son du site d'après ses oscillateurs ([forme, fréquence de départ]), lancés dans la même tâche.
 * Signatures relevées dans src/client/sound.ts (playSound et playCardSound). Renvoie une liste de noms : plusieurs
 * sons peuvent partir dans la même tâche.
 */
export function classerSon(osc) {
  const reste = osc.map(([type, f]) => `${type}:${f}`);
  const prend = cles => {
    if (!cles.every(k => reste.includes(k))) return false;
    for (const k of cles) reste.splice(reste.indexOf(k), 1);
    return true;
  };
  const sons = [];
  // Carte : nappe (4 sinus 440·2^(s/12)) puis signature (générique, glace, ou une carte du Duel)
  const nappe = [0, 4, 7, 12].map(s => `sine:${Math.round(440 * 2 ** (s / 12) * 100) / 100}`);
  for (let guard = 0; guard < 8 && reste.length; guard++) {
    if (prend(nappe)) {
      if (prend(['triangle:660'])) sons.push('card:generique');
      else if (prend(['sine:2093', 'sine:2637', 'sine:3136', 'sine:3951'])) sons.push('card:glace');
      else sons.push('card:autre');
    } else if (prend(['triangle:784', 'triangle:659', 'triangle:523', 'triangle:392'])) sons.push('end');
    else if (prend(['triangle:523', 'triangle:659', 'triangle:784'])) sons.push('start');
    else if (prend(['triangle:880', 'sine:1320'])) sons.push('check');
    else if (prend(['sine:988', 'sine:1319'])) sons.push('notify');
    else if (prend(['triangle:180'])) sons.push('capture');
    else if (prend(['sine:220'])) sons.push('move');
    else if (prend(['square:1200'])) sons.push('low');
    else if (prend(['sine:660'])) sons.push('select');
    else if (prend(['sawtooth:200'])) sons.push('error');
    else break;
  }
  if (reste.length) sons.push(`inconnu(${reste.join(',')})`);
  return sons;
}

export class Rush {
  /**
   * @param {import('playwright').Page} page page pilotée (horlogeRush injectée)
   * @param {string} dossier dossier de sortie
   * @param {string} nom nom du rush (fichiers <nom>.mp4 et <nom>.json)
   * @param {{ largeur: number, hauteur: number, dpr: number, description?: string }} vue
   */
  constructor(page, dossier, nom, vue) {
    this.page = page;
    this.nom = nom;
    this.vue = vue;
    this.dossier = dossier;
    mkdirSync(dossier, { recursive: true });
    this.fichier = path.join(dossier, `${nom}.mp4`);
    this.images = 0;
    this.evenements = [];
    this.debut = Date.now();
    const W = Math.round(vue.largeur * vue.dpr);
    const H = Math.round(vue.hauteur * vue.dpr);
    this.taille = { largeur: W, hauteur: H };
    this.ff = spawn(
      'ffmpeg',
      [
        '-hide_banner', '-loglevel', 'error', '-y',
        '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
        '-vf', `scale=${W}:${H}:in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p`,
        '-c:v', 'libx264', '-preset', 'slow', '-crf', '12', '-pix_fmt', 'yuv420p',
        '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
        '-r', String(FPS), '-movflags', '+faststart', '-an', this.fichier,
      ],
      { stdio: ['pipe', 'inherit', 'inherit'] },
    );
    this.fini = new Promise((resolve, reject) => {
      this.ff.on('exit', code => (code === 0 ? resolve() : reject(new Error(`ffmpeg ${nom} : code ${code}`))));
      this.ff.on('error', reject);
    });
  }

  /** Temps de la prochaine image, en secondes depuis le début du rush. */
  get t() {
    return +(this.images / FPS).toFixed(3);
  }

  ev(e) {
    this.evenements.push({ t: this.t, ...e });
  }
  mark(label) {
    this.ev({ type: 'mark', label });
  }
  move(san) {
    this.ev({ type: 'move', san });
  }
  cast(card) {
    this.ev({ type: 'cast', card });
  }

  /** Sons relevés dans la page depuis le dernier relevé, datés de la prochaine image. */
  async releverSons() {
    const sons = await this.page.evaluate(() => window.__sons.splice(0));
    for (const s of sons) for (const kind of classerSon(s.osc)) this.ev({ type: 'sound', kind });
    return sons.length;
  }

  /** Une image : un pas d'horloge, les sons du pas, la capture. */
  async image() {
    await this.page.evaluate(ms => window.__step(ms), PAS);
    await this.releverSons();
    const buf = await this.page.screenshot({ type: 'jpeg', quality: 95, animations: 'allow', caret: 'initial' });
    if (!this.ff.stdin.write(buf)) await new Promise(r => this.ff.stdin.once('drain', r));
    this.images++;
  }

  /** `n` images. */
  async images_(n) {
    for (let i = 0; i < n; i++) await this.image();
  }
  /** `s` secondes de vidéo. */
  async duree(s) {
    await this.images_(Math.round(s * FPS));
  }
  /** Des images jusqu'à ce que `fn` (évaluée dans la page) soit vraie, au plus `max` secondes de vidéo. */
  async jusqua(fn, label, max = 10, arg) {
    for (let i = 0; i <= max * FPS; i++) {
      if (await this.page.evaluate(fn, arg)) return i;
      await this.image();
    }
    throw new Error(`${this.nom} : ${label} : état attendu absent après ${max} s de vidéo`);
  }

  /**
   * Temps mort coupé : l'horloge de la page avance (pas de `pas` ms) sans aucune image, jusqu'à ce que `fn` soit vraie.
   * Les sons de cette attente sont datés de la prochaine image.
   */
  async avancer(fn, label, { pas = PAS, max = 30000, arg } = {}) {
    let n = 0;
    while (!(await this.page.evaluate(fn, arg))) {
      if (n * pas > max) throw new Error(`${this.nom} : ${label} : état attendu absent après ${max} ms d'horloge`);
      await this.page.evaluate(ms => window.__step(ms), pas);
      n++;
    }
    return n;
  }

  /** Temps mort coupé, horloge arrêtée : attend en temps réel que `fn` soit vraie (réseau, IA), sans pas ni image. */
  async attendre(fn, label, { max = 30000, arg } = {}) {
    const t0 = Date.now();
    while (!(await this.page.evaluate(fn, arg))) {
      if (Date.now() - t0 > max) throw new Error(`${this.nom} : ${label} : délai réel dépassé (${max} ms)`);
      await sleep(40);
    }
  }

  /** Toucher en (x, y) CSS : relevé (pixels de la vidéo) et joué au doigt (touchscreen). */
  async toucher(x, y, label) {
    this.ev({ type: 'touch', x: Math.round(x * this.vue.dpr), y: Math.round(y * this.vue.dpr), ...(label ? { label } : {}) });
    await this.page.touchscreen.tap(x, y);
  }
  /** Toucher le centre d'un élément (sélecteur CSS ou Locator). */
  async toucherElement(cible, label) {
    const loc = typeof cible === 'string' ? this.page.locator(cible).first() : cible;
    const box = await loc.boundingBox();
    if (!box) throw new Error(`${this.nom} : ${label ?? cible} : élément absent ou caché`);
    await this.toucher(box.x + box.width / 2, box.y + box.height / 2, label);
    return box;
  }

  /** Termine la vidéo et écrit <nom>.json. */
  async fermer(extra = {}) {
    this.ff.stdin.end();
    await this.fini;
    const info = {
      nom: this.nom,
      fichier: path.basename(this.fichier),
      duree: +(this.images / FPS).toFixed(3),
      fps: FPS,
      images: this.images,
      largeur: this.taille.largeur,
      hauteur: this.taille.hauteur,
      vue: { largeurCSS: this.vue.largeur, hauteurCSS: this.vue.hauteur, dpr: this.vue.dpr },
      ...(this.vue.description ? { description: this.vue.description } : {}),
      ...extra,
      evenements: this.evenements,
    };
    writeFileSync(path.join(this.dossier, `${this.nom}.json`), JSON.stringify(info, null, 2) + '\n');
    console.log(`  ${this.nom} : ${info.duree} s, ${this.images} images, ${info.largeur}×${info.hauteur}, ${((Date.now() - this.debut) / 1000).toFixed(0)} s de capture`);
    return info;
  }
}
