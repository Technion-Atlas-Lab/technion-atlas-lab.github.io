// Gives a ticket its own folder (npm run worktree), so sessions that run at
// once never switch branches, or commit, under each other in one checkout.
// Makes .claude/worktrees/<branch> on a new branch from origin/main, sharing
// the main checkout's node_modules; with --remove, deletes the folder and the
// branch, once origin/main holds the branch.
//
// Usage: npm run worktree -- <branch>
//        npm run worktree -- --remove <branch>
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const git = (...args) => spawnSync('git', args, { encoding: 'utf8' });
const stop = (message) => {
  console.error(message);
  process.exit(1);
};
const gitOrStop = (...args) => {
  const result = git(...args);
  if (result.status !== 0) stop(`git ${args.join(' ')} failed:\n${result.stderr.trim()}`);
  return result.stdout.trim();
};

const remove = process.argv[2] === '--remove';
const branch = process.argv[remove ? 3 : 2];
if (!branch) stop('Usage: npm run worktree -- <branch>, or npm run worktree -- --remove <branch>');

// The main checkout, even when this runs inside another worktree.
const mainCheckout = path.dirname(gitOrStop('rev-parse', '--path-format=absolute', '--git-common-dir'));
const folder = path.join(mainCheckout, '.claude', 'worktrees', branch);
gitOrStop('fetch', '-q', 'origin', 'main');

if (remove) {
  if (git('merge-base', '--is-ancestor', branch, 'origin/main').status !== 0) {
    stop(`Branch ${branch} is not merged into origin/main; kept ${folder}.`);
  }
  if (fs.existsSync(folder)) gitOrStop('-C', mainCheckout, 'worktree', 'remove', folder);
  gitOrStop('-C', mainCheckout, 'branch', '-D', branch);
  console.log(`Removed ${folder} and branch ${branch}.`);
} else {
  gitOrStop('-C', mainCheckout, 'worktree', 'add', '-q', folder, '-b', branch, 'origin/main');
  const modules = path.join(mainCheckout, 'node_modules');
  if (fs.existsSync(modules)) fs.symlinkSync(fs.realpathSync(modules), path.join(folder, 'node_modules'));
  console.log(`Made ${folder} on branch ${branch}, from origin/main. Work there.`);
}
