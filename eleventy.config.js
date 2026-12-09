// Turns src/ into the published site in _site/.
//
// Only src/ is template input, so the repo's docs and agent files (CLAUDE.md,
// README, GLOSSARY, docs/, .claude/) are never published.
import { rmSync } from 'node:fs';

export default function (eleventyConfig) {
  // Copied, not processed: the site has no bundling or image resizing, so a
  // committed photo is published exactly as committed (ADR-0001).
  eleventyConfig.addPassthroughCopy({ 'src/assets': 'assets' });

  // A build starts from an empty _site/, so a page that was removed or renamed
  // cannot linger there and pass the tests locally while CI, which always
  // builds from scratch, fails.
  eleventyConfig.on('eleventy.before', ({ directories, runMode }) => {
    if (runMode === 'build') rmSync(directories.output, { recursive: true, force: true });
  });

  return {
    dir: { input: 'src', output: '_site', includes: '_includes', data: '_data' },
    templateFormats: ['njk'],
    htmlTemplateEngine: 'njk',
  };
}
