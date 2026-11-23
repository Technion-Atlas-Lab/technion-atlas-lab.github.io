// The worktree command (tools/worktree.js) gives each ticket its own folder,
// so sessions that run at once never switch branches under each other: it
// makes a worktree on a new branch from origin/main, sharing the packages
// already installed, and removes it once its branch is merged. Each test runs
// it in a made-up repository with its own made-up origin.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '@playwright/test';

const TOOL = path.resolve('tools/worktree.js');

const git = (cwd, ...args) => {
  const run = spawnSync('git', args, { cwd, encoding: 'utf8' });
  if (run.status !== 0) throw new Error(`git ${args.join(' ')}: ${run.stderr}`);
  return run.stdout.trim();
};

// A clone of a made-up origin whose main has one commit, with node_modules
// installed in the clone.
function repository(testInfo) {
  const dir = path.resolve('.builds', 'worktree', `${testInfo.testId}-${testInfo.retry}`);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const origin = path.join(dir, 'origin.git');
  const clone = path.join(dir, 'clone');
  git(dir, 'init', '-q', '--bare', '-b', 'main', origin);
  git(dir, 'clone', '-q', origin, clone);
  for (const [key, value] of [['user.name', 'Test'], ['user.email', 'test@example.org']]) git(clone, 'config', key, value);
  fs.writeFileSync(path.join(clone, 'README.md'), 'A made-up repository.\n');
  fs.writeFileSync(path.join(clone, '.gitignore'), 'node_modules\n.claude/worktrees/\n');
  git(clone, 'add', '.');
  git(clone, 'commit', '-q', '-m', 'First');
  git(clone, 'push', '-q', 'origin', 'main');
  fs.mkdirSync(path.join(clone, 'node_modules', 'tool'), { recursive: true });
  return clone;
}

const worktree = (clone, ...args) => {
  const run = spawnSync('node', [TOOL, ...args], { cwd: clone, encoding: 'utf8' });
  return { status: run.status, output: `${run.stdout}\n${run.stderr}` };
};

test('makes a worktree on a new branch from origin/main, sharing the installed packages', ({}, testInfo) => {
  const clone = repository(testInfo);
  const run = worktree(clone, 'ticket-1');
  expect(run.status, run.output).toBe(0);
  const folder = path.join(clone, '.claude', 'worktrees', 'ticket-1');
  expect(run.output).toContain(folder);
  expect(git(folder, 'branch', '--show-current')).toBe('ticket-1');
  expect(git(folder, 'rev-parse', 'HEAD')).toBe(git(clone, 'rev-parse', 'origin/main'));
  expect(fs.existsSync(path.join(folder, 'node_modules', 'tool'))).toBe(true);
  expect(git(folder, 'status', '--short')).toBe('');
});

test('keeps a worktree whose branch origin/main does not hold, and says why', ({}, testInfo) => {
  const clone = repository(testInfo);
  worktree(clone, 'ticket-2');
  const folder = path.join(clone, '.claude', 'worktrees', 'ticket-2');
  fs.writeFileSync(path.join(folder, 'work.txt'), 'Work.\n');
  git(folder, 'add', '.');
  git(folder, 'commit', '-q', '-m', 'Work');
  const run = worktree(clone, '--remove', 'ticket-2');
  expect(run.status).not.toBe(0);
  expect(run.output).toMatch(/ticket-2.*not merged/);
  expect(fs.existsSync(folder)).toBe(true);
});

test('removes a worktree and its branch once origin/main holds the branch', ({}, testInfo) => {
  const clone = repository(testInfo);
  worktree(clone, 'ticket-3');
  const folder = path.join(clone, '.claude', 'worktrees', 'ticket-3');
  fs.writeFileSync(path.join(folder, 'work.txt'), 'Work.\n');
  git(folder, 'add', '.');
  git(folder, 'commit', '-q', '-m', 'Work');
  git(folder, 'push', '-q', 'origin', 'ticket-3:main');
  const run = worktree(clone, '--remove', 'ticket-3');
  expect(run.status, run.output).toBe(0);
  expect(fs.existsSync(folder)).toBe(false);
  expect(git(clone, 'branch', '--list', 'ticket-3')).toBe('');
});
