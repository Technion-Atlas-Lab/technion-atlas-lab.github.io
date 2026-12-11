// Turns src/ into the published site in _site/.
//
// Only src/ is template input, so the repo's docs and agent files (CLAUDE.md,
// README, GLOSSARY, docs/, .claude/) are never published.
import { existsSync, readFileSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';

// A content check: one line per problem in the Partners, naming the data file,
// the Partner and the problem in plain English, so the Maintainer can fix the
// content without reading code.
const PARTNERS = 'src/_data/partners.json';
const LOGO_EXAMPLE = 'A logo is written like /assets/images/partners/name.png, for a file committed at src/assets/images/partners/name.png.';

function partnerProblems() {
  let partners;
  // This runs before Eleventy reads the data, so it must name the file itself
  // when the JSON cannot be read.
  try {
    partners = JSON.parse(readFileSync(PARTNERS, 'utf8'));
  } catch (error) {
    return [`${PARTNERS} could not be read as JSON (${error.message}). Look for a missing or extra comma, quote or bracket there.`];
  }
  if (!Array.isArray(partners)) return [`${PARTNERS} must be a list of Partners, between [ and ].`];
  return partners.flatMap((entry, index) => {
    const partner = entry ?? {};
    const problems = [];
    const named = typeof partner.name === 'string' && partner.name.trim() !== '';
    // A Partner without a name can only be pointed to by its place in the list.
    const partnerLabel = named ? `the Partner "${partner.name}"` : `Partner number ${index + 1} in the list`;
    if (!named) {
      problems.push(`${PARTNERS}: ${partnerLabel} has an empty name. Every Partner needs one: it is shown when there is no logo, and read out in place of the logo.`);
    }
    const logo = partner.logo ? String(partner.logo) : '';
    const file = join('src', logo);
    // Only files under src/assets/ are published, at /assets/.
    if (logo && !logo.startsWith('/assets/')) {
      problems.push(`${PARTNERS}: ${partnerLabel} names the logo "${logo}", which is not under /assets/. ${LOGO_EXAMPLE}`);
    } else if (logo && !(existsSync(file) && statSync(file).isFile())) {
      problems.push(`${PARTNERS}: ${partnerLabel} names the logo "${logo}", but there is no file at ${file}. Add it there, correct the path, or remove "logo" to show the Partner's name instead.`);
    }
    return problems;
  });
}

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

  // Inconsistent content stops the build, so it is never published.
  eleventyConfig.on('eleventy.before', () => {
    const problems = partnerProblems();
    if (problems.length) throw new Error(`The content has ${problems.length} problem(s):\n- ${problems.join('\n- ')}`);
  });

  return {
    dir: { input: 'src', output: '_site', includes: '_includes', data: '_data' },
    templateFormats: ['njk'],
    htmlTemplateEngine: 'njk',
  };
}
