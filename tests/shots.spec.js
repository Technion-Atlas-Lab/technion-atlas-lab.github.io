// The screenshots for review (tools/shots.js): each page at each width is
// saved as tiles no taller than an image viewer shows at full size, so a page
// longer than that is never shrunk until its text cannot be read. The test
// takes them of the test content set, into a folder of its own.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '@playwright/test';

const SHOTS_DIR = path.join('.builds', 'shots-test-output');
const TILE_HEIGHT = 1800;

// A PNG's width and height, read from its header.
const size = (file) => {
  const header = fs.readFileSync(file).subarray(16, 24);
  return { width: header.readUInt32BE(0), height: header.readUInt32BE(4) };
};

test('a long page is saved as tiles no taller than 1800 px, at each width', () => {
  const run = spawnSync('node', ['tools/shots.js', '/people/'], {
    encoding: 'utf8',
    env: { ...process.env, SITE_CONTENT_DIR: 'tests/content', SHOTS_DIR },
  });
  expect(run.status, run.stderr).toBe(0);
  const files = fs.readdirSync(SHOTS_DIR).sort();
  for (const width of [390, 768, 1280]) {
    const tiles = files.filter((file) => file.startsWith(`people@${width}-`));
    expect(tiles.length, `tiles at ${width} px`).toBeGreaterThan(0);
    for (const tile of tiles) {
      const { width: tileWidth, height } = size(path.join(SHOTS_DIR, tile));
      expect(tileWidth).toBe(width);
      expect(height).toBeLessThanOrEqual(TILE_HEIGHT);
    }
  }
  // At phone width the People page of the test content set is longer than one tile.
  expect(files.filter((file) => file.startsWith('people@390-')).length).toBeGreaterThan(1);
});
