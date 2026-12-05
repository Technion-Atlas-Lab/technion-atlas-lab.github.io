// The preflight (tools/preflight.js) opens npm run check: it names the commit
// the check runs on, and stops the check when the installed packages are
// missing or are not the versions package-lock.json pins, since a check run on
// those passes or fails for reasons that are not in the code. Each test runs
// it on a made-up project folder.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '@playwright/test';

// A project folder whose package-lock.json pins `tool` at 2.0.0, with
// `installed` as the version in node_modules (none: no node_modules at all).
function project(testInfo, installed) {
  const dir = path.join('.builds', 'preflight', `${testInfo.testId}-${testInfo.retry}`);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'package-lock.json'), JSON.stringify({
    lockfileVersion: 3,
    packages: { '': { name: 'made-up', devDependencies: { tool: '^2.0.0' } }, 'node_modules/tool': { version: '2.0.0' } },
  }));
  if (installed) {
    fs.mkdirSync(path.join(dir, 'node_modules', 'tool'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'node_modules', 'tool', 'package.json'), JSON.stringify({ name: 'tool', version: installed }));
  }
  return dir;
}

const preflight = (dir) => {
  const run = spawnSync('node', ['tools/preflight.js', dir], { encoding: 'utf8' });
  return { status: run.status, output: `${run.stdout}\n${run.stderr}` };
};

test('the check stops when the packages were never installed, and says to install them', ({}, testInfo) => {
  const run = preflight(project(testInfo, null));
  expect(run.status).not.toBe(0);
  expect(run.output).toMatch(/node_modules.*npm ci/);
});

test('the check stops when an installed package is not the version the lock file pins, and names it', ({}, testInfo) => {
  const run = preflight(project(testInfo, '1.0.0'));
  expect(run.status).not.toBe(0);
  expect(run.output).toMatch(/tool.*1\.0\.0.*2\.0\.0.*npm ci/);
});

test('the check goes on when the installed packages match the lock file', ({}, testInfo) => {
  expect(preflight(project(testInfo, '2.0.0')).status).toBe(0);
});

test('the check stops on a linked node_modules that is not what the lock file pins, and says to delete the link before installing', ({}, testInfo) => {
  const dir = project(testInfo, '1.0.0');
  // A worktree shares the main checkout's packages through a link; npm ci run
  // through it would empty the main checkout's node_modules.
  const shared = `${dir}-shared-modules`;
  fs.rmSync(shared, { recursive: true, force: true });
  fs.renameSync(path.join(dir, 'node_modules'), shared);
  fs.symlinkSync(path.resolve(shared), path.join(dir, 'node_modules'));
  const run = preflight(dir);
  expect(run.status).not.toBe(0);
  expect(run.output).toMatch(/link.*rm node_modules.*npm ci/);
});

test('the check names the commit it runs on, even when it stops', ({}, testInfo) => {
  const head = spawnSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).stdout.trim();
  expect(preflight('.').output).toContain(head);
  expect(preflight(project(testInfo, null)).output).toContain(head);
});
