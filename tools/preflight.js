// The first step of npm run check: names the commit the check runs on, and
// stops the check when node_modules is missing or holds a version of a
// package the project lists other than the one package-lock.json pins. A
// worktree made without `npm ci`, or one left behind by a Playwright upgrade,
// would otherwise run the check on the wrong code or the wrong browser and
// pass or fail for reasons that are not in the change.
//
// Usage: node tools/preflight.js [project folder]   (default: this repository)
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../lib/content.js';

const dir = path.resolve(process.argv[2] ?? ROOT);
const head = spawnSync('git', ['-C', dir, 'log', '-1', '--format=%h %s'], { encoding: 'utf8' });
console.log(`Checking ${head.status === 0 ? head.stdout.trim() : dir}`);

const lock = JSON.parse(fs.readFileSync(path.join(dir, 'package-lock.json'), 'utf8'));
const root = lock.packages[''];
const listed = Object.keys({ ...root.dependencies, ...root.devDependencies });

const modules = path.join(dir, 'node_modules');
// A worktree's node_modules is a link to the main checkout's, which npm ci
// run through the link would empty for every session.
const linked = fs.lstatSync(modules, { throwIfNoEntry: false })?.isSymbolicLink();
const stop = (problem) => {
  const install = linked
    ? `node_modules here is a link to another checkout's packages: delete the link (rm node_modules), then run npm ci in ${dir}`
    : `Run npm ci in ${dir}`;
  console.error(`${problem}. ${install}, then the check again.`);
  process.exit(1);
};

if (!fs.existsSync(modules)) stop('There is no node_modules');
for (const name of listed) {
  const pinned = lock.packages[`node_modules/${name}`]?.version;
  const file = path.join(modules, name, 'package.json');
  const installed = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')).version : 'missing';
  if (installed !== pinned) stop(`node_modules holds ${name} ${installed}, but package-lock.json pins ${pinned}`);
}
