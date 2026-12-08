// Site construit (dist/) lancé par scripts/serveur-jetable.mjs (base PGlite neuve, port libre), sans commande : il reste
// ouvert jusqu'à arreter(). Rien n'est construit ici : npm run build d'abord.
import { spawn } from 'node:child_process';
import path from 'node:path';

/** Lance le serveur jetable ; renvoie { base, arreter }. */
export async function lancerServeur(racine, { env = [] } = {}) {
  const args = [path.join(racine, 'scripts/serveur-jetable.mjs'), ...env.map(e => `--env=${e}`)];
  const enfant = spawn(process.execPath, args, { cwd: racine, stdio: ['ignore', 'pipe', 'pipe'] });
  let sortie = '';
  const base = await new Promise((resolve, reject) => {
    const lire = chunk => {
      sortie += chunk;
      const m = /serveur-jetable : (http:\/\/localhost:\d+) \(base/.exec(sortie);
      if (m) resolve(m[1]);
    };
    enfant.stdout.on('data', lire);
    enfant.stderr.on('data', lire);
    enfant.on('exit', code => reject(new Error(`serveur jetable arrêté (code ${code}) :\n${sortie}`)));
  });
  const arreter = () =>
    new Promise(resolve => {
      if (enfant.exitCode !== null) return resolve();
      enfant.once('exit', () => resolve());
      enfant.kill('SIGTERM');
    });
  return { base, arreter };
}
