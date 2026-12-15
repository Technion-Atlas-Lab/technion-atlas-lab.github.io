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
    const logo = fileProblem(PARTNERS, partnerLabel, 'logo', partner.logo, LOGO_EXAMPLE, 'remove "logo" to show the Partner\'s name instead');
    if (logo) problems.push(logo);
    return problems;
  });
}

// A content check like the one above, for the Publications. `areaIds` are the
// Research Areas' ids, or null when research.json could not be read, which
// already has its own problem.
const PUBLICATIONS = 'src/_data/publications.json';

const blank = (value) => value === undefined || value === null || String(value).trim() === '';

function publicationProblems(areaIds) {
  let publications;
  try {
    publications = JSON.parse(readFileSync(PUBLICATIONS, 'utf8'));
  } catch (error) {
    // JSON.parse names the place as "line 8 column 7"; the rest of its
    // message is jargon the Maintainer does not need.
    const place = error.message.match(/line (\d+) column (\d+)/);
    const where = place ? ` near line ${place[1]}, column ${place[2]}` : ` (${error.message})`;
    return [`${PUBLICATIONS} is not valid JSON${where}. Look there for a missing comma, quote or bracket.`];
  }
  const problems = [];
  for (const list of ['preprints', 'published']) {
    if (!Array.isArray(publications[list])) {
      problems.push(`${PUBLICATIONS} has no "${list}" list. It needs one, even an empty one: "${list}": [].`);
      continue;
    }
    publications[list].forEach((publication, index) => {
      const publicationName = blank(publication.title)
        ? `Publication ${index + 1} in "${list}"`
        : `Publication ${index + 1} in "${list}" ("${publication.title}")`;
      const missing = ['title', 'authors', 'venue', 'year'].filter((field) => blank(publication[field]));
      if (missing.length) {
        problems.push(`${PUBLICATIONS}: ${publicationName} has no ${missing.map((field) => `"${field}"`).join(' and no ')}.`);
      }
      // The list is sorted by year, so a year that is not a number would
      // silently land in the wrong place.
      if (!blank(publication.year) && !Number.isInteger(publication.year)) {
        problems.push(`${PUBLICATIONS}: ${publicationName} has the year ${JSON.stringify(publication.year)}; a year is a number, such as 2025, written without quotes.`);
      }
      problems.push(...researchAreaListProblems(publication.researchAreas, publicationName, areaIds));
    });
  }
  return problems;
}

// What is wrong with a Publication's list of Research Areas. An unknown id
// would silently drop the Publication from the area it was meant for.
function researchAreaListProblems(listed, publicationName, areaIds) {
  if (listed === undefined) return [];
  const example = 'It is a list of Research Area ids, such as "researchAreas": ["research-area-one"], or [] for none.';
  if (!Array.isArray(listed)) {
    return [`${PUBLICATIONS}: ${publicationName} has "researchAreas": ${JSON.stringify(listed)}. ${example}`];
  }
  const problems = [];
  listed.forEach((id, index) => {
    if (listed.indexOf(id) !== index) {
      problems.push(`${PUBLICATIONS}: ${publicationName} lists the Research Area "${id}" twice.`);
    } else if (areaIds && !areaIds.includes(id)) {
      const known = areaIds.length ? `The Research Areas are: ${areaIds.join(', ')}.` : 'It has no Research Areas yet.';
      problems.push(`${PUBLICATIONS}: ${publicationName} lists the Research Area "${id}", which is not in ${RESEARCH}. ${known}`);
    }
  });
  return problems;
}

// A content check like those above, for the Research Areas. It returns the
// areas' ids too, which the Publications' check needs.
const RESEARCH = 'src/_data/research.json';
const IMAGE_EXAMPLE = 'An image is written like /assets/images/research/name.jpg, for a file committed at src/assets/images/research/name.jpg.';

function researchProblems() {
  const { data, problem } = readData(RESEARCH);
  if (problem) return { problems: [problem], areaIds: null };
  const problems = [];
  if (blank(data?.intro)) problems.push(`${RESEARCH} has an empty intro, the paragraph at the top of the Research page.`);
  if (!Array.isArray(data?.areas)) {
    problems.push(`${RESEARCH} must have an "areas" list of Research Areas, between [ and ].`);
    return { problems, areaIds: null };
  }
  const areaIds = [];
  data.areas.forEach((entry, index) => {
    const area = entry ?? {};
    const areaLabel = blank(area.title) ? `Research Area number ${index + 1} in the list` : `the Research Area "${area.title}"`;
    for (const [field, use] of [
      ['title', 'its heading on Research and on its own page'],
      ['summary', 'its text on Research and at the top of its own page'],
    ]) {
      if (blank(area[field])) problems.push(`${RESEARCH}: ${areaLabel} has an empty ${field}, ${use}.`);
    }

    const id = blank(area.id) ? '' : String(area.id);
    if (!id) {
      problems.push(`${RESEARCH}: ${areaLabel} has an empty id. The id ends the address of its page, as in /research/research-area-one/, and Publications list it.`);
    } else if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) {
      problems.push(`${RESEARCH}: ${areaLabel} has the id "${id}"; an id may use only lowercase letters, digits and single hyphens, such as "research-area-one".`);
    } else if (areaIds.includes(id)) {
      problems.push(`${RESEARCH}: ${areaLabel} has the id "${id}", which another Research Area has too; each needs its own.`);
    } else {
      areaIds.push(id);
    }

    // Only files under src/assets/ are published, at /assets/.
    const image = blank(area.image) ? '' : String(area.image);
    const file = join('src', image);
    if (!image) {
      problems.push(`${RESEARCH}: ${areaLabel} has an empty image, the picture beside it on Research. ${IMAGE_EXAMPLE}`);
    } else if (!image.startsWith('/assets/')) {
      problems.push(`${RESEARCH}: ${areaLabel} names the image "${image}", which is not under /assets/. ${IMAGE_EXAMPLE}`);
    } else if (!(existsSync(file) && statSync(file).isFile())) {
      problems.push(`${RESEARCH}: ${areaLabel} names the image "${image}", but there is no file at ${file}. Add it there or correct the path.`);
    }
  });
  return { problems, areaIds };
}

// Content checks like those above, for the Members and the Alumni.
const MEMBERS = 'src/_data/members.json';
const ALUMNI = 'src/_data/alumni.json';
const PHOTO_EXAMPLE = 'A photo is written like /assets/images/people/jane-doe.jpg, for a file committed at src/assets/images/people/jane-doe.jpg.';

// The lab's roles, in the order Lab Members lists them (GLOSSARY, "Member").
const ROLES = ['Lab Director', 'Postdoctoral Fellow', 'PhD Student', 'MSc Student', 'Undergraduate Student'];
const ROLE_ORDER = `Keep one group per role, in this order: ${ROLES.join(', ')}.`;

// The data in a JSON file, or the problem naming the file when it cannot be read.
function readData(file) {
  try {
    return { data: JSON.parse(readFileSync(file, 'utf8')) };
  } catch (error) {
    return { problem: `${file} could not be read as JSON (${error.message}). Look for a missing or extra comma, quote or bracket there.` };
  }
}

// What is wrong with a file the content names (a logo, photo or PDF), or null
// when it is fine or there is none. Only files under src/assets/ are
// published, at /assets/. `example` shows how its address is written, and
// `otherwise` is how to do without the file.
function fileProblem(file, itemLabel, kind, address, example, otherwise) {
  if (!address) return null;
  const path = join('src', String(address));
  if (!String(address).startsWith('/assets/')) {
    return `${file}: ${itemLabel} names the ${kind} "${address}", which is not under /assets/. ${example}`;
  }
  if (!(existsSync(path) && statSync(path).isFile())) {
    return `${file}: ${itemLabel} names the ${kind} "${address}", but there is no file at ${path}. Add it there, correct the path, or ${otherwise}.`;
  }
  return null;
}

// Every Member in members.json's data, across its groups. It skips what the
// Members' check lets through, a group without people, so a Student Project
// still gets its plain-English check instead of a crash.
function membersIn(data) {
  const groups = Array.isArray(data?.groups) ? data.groups : [];
  return groups.flatMap((group) => (Array.isArray(group?.people) ? group.people : [])).filter(Boolean);
}

function memberProblems() {
  const { data, problem } = readData(MEMBERS);
  if (problem) return [problem];
  if (!Array.isArray(data?.groups)) return [`${MEMBERS} must have a "groups" list, one group per role.`];
  const problems = [];
  // Who has each id so far. An id is the address of a Member's card, so two
  // Members with one id would send a link to the wrong card.
  const idOwners = new Map();
  // The place in ROLES of the last group's role, as the groups follow the
  // fixed role order.
  let previousRank = -1;

  data.groups.forEach((group, g) => {
    const groupLabel = blank(group?.title) ? `group number ${g + 1}` : `the group "${group.title}"`;
    if (blank(group?.title)) problems.push(`${MEMBERS}: ${groupLabel} has an empty title, the heading shown above it.`);
    const people = Array.isArray(group?.people) ? group.people : [];

    people.forEach((entry, p) => {
      const person = entry ?? {};
      const memberLabel = blank(person.name) ? `Member number ${p + 1} in ${groupLabel}` : `the Member "${person.name}"`;
      if (blank(person.name)) problems.push(`${MEMBERS}: ${memberLabel} has an empty name.`);

      const id = blank(person.id) ? '' : String(person.id);
      if (!id) {
        problems.push(`${MEMBERS}: ${memberLabel} has an empty id. The id ends the address of their card, as in /lab-members/#jane-doe.`);
      } else if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) {
        problems.push(`${MEMBERS}: ${memberLabel} has the id "${id}"; an id may use only lowercase letters, digits and single hyphens, such as "jane-doe".`);
      } else if (idOwners.has(id)) {
        problems.push(`${MEMBERS}: ${memberLabel} has the id "${id}", which ${idOwners.get(id)} has too; each Member needs their own.`);
      } else {
        idOwners.set(id, memberLabel);
      }

      if (blank(person.role)) {
        problems.push(`${MEMBERS}: ${memberLabel} has an empty role. It is one of: ${ROLES.join(', ')}.`);
      } else if (!ROLES.includes(person.role)) {
        problems.push(`${MEMBERS}: ${memberLabel} has the role "${person.role}", which is not one of the lab's roles: ${ROLES.join(', ')}.`);
      }

      const photo = fileProblem(MEMBERS, memberLabel, 'photo', person.photo, PHOTO_EXAMPLE, 'set "photo" to null to show their initials');
      if (photo) problems.push(photo);
    });

    const roles = [...new Set(people.map((person) => person?.role).filter((role) => ROLES.includes(role)))];
    const ranks = roles.map((role) => ROLES.indexOf(role));
    if (roles.length > 1) {
      problems.push(`${MEMBERS}: ${groupLabel} mixes ${roles.map((role) => `${role}s`).join(' and ')}. ${ROLE_ORDER}`);
    } else if (roles.length === 1 && ranks[0] <= previousRank) {
      problems.push(`${MEMBERS}: ${groupLabel} holds ${roles[0]}s but comes after the group of ${ROLES[previousRank]}s. ${ROLE_ORDER}`);
    }
    previousRank = Math.max(previousRank, ...ranks);
  });
  return problems;
}

// An Alumnus may keep the id they had as a Member, so a Past Project they
// supervised still names them. Every id, a Member's or an Alumnus's, names
// one person.
function alumniProblems() {
  const { data, problem } = readData(ALUMNI);
  if (problem) return [problem];
  if (!Array.isArray(data?.people)) return [`${ALUMNI} must have a "people" list of Alumni.`];
  // Every Member's id, or none when members.json cannot be read: its own
  // check reports that.
  const memberIds = new Set(membersIn(readData(MEMBERS).data).map((member) => member.id));
  const idOwners = new Map();
  return data.people.flatMap((entry, index) => {
    const person = entry ?? {};
    const alumnusLabel = blank(person.name) ? `Alumnus number ${index + 1} in the list` : `the Alumnus "${person.name}"`;
    const problems = [];
    if (blank(person.name)) problems.push(`${ALUMNI}: ${alumnusLabel} has an empty name.`);
    if (person.id !== undefined) {
      const id = String(person.id ?? '');
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) {
        problems.push(`${ALUMNI}: ${alumnusLabel} has the id "${id}"; an id may use only lowercase letters, digits and single hyphens, such as "jane-doe". Keep the id they had in ${MEMBERS}, or remove "id".`);
      } else if (memberIds.has(id)) {
        problems.push(`${ALUMNI}: ${alumnusLabel} has the id "${id}", which a Member in ${MEMBERS} has too. Someone who has left is an Alumnus only: remove their entry from ${MEMBERS}.`);
      } else if (idOwners.has(id)) {
        problems.push(`${ALUMNI}: ${alumnusLabel} has the id "${id}", which ${idOwners.get(id)} has too; each Alumnus needs their own.`);
      } else {
        idOwners.set(id, alumnusLabel);
      }
    }
    if (blank(person.currentPosition)) problems.push(`${ALUMNI}: ${alumnusLabel} has an empty currentPosition, where they are now.`);
    const photo = fileProblem(ALUMNI, alumnusLabel, 'photo', person.photo, PHOTO_EXAMPLE, 'remove "photo" to show their initials');
    if (photo) problems.push(photo);
    return problems;
  });
}

// A content check like those above, for the News items.
const NEWS = 'src/_data/news.json';
const NEWS_IMAGE_EXAMPLE = 'An image is written like /assets/images/news/name.jpg, for a file committed at src/assets/images/news/name.jpg.';
// The News types, each with the label the News page shows for it. A new type
// is added here, and the check below accepts it. An Event keeps its label once
// its date has passed, so the label does not say "upcoming".
const NEWS_TYPES = { event: 'Event', talk: 'Talk', press: 'Press', award: 'Award', visit: 'Visit' };

// A News item's id on the News page, made from its title, so a link to
// /news/#<id> lands on it: "One Agent to Rule Them All" is
// "one-agent-to-rule-them-all".
const newsItemId = (title) =>
  String(title)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '');

// Today in Israel, where the lab is, written year-month-day, wherever the
// build runs.
const todayAtTheLab = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' }).format(new Date());

// Whether an Event dated `date` is still to come on `today`: on its day or
// before it, or, dated by its month alone, until that month ends. Both are
// written year-month(-day), so they compare as text.
const notYetPast = (date, today) => String(date) >= today.slice(0, String(date).length);

// The Publication with this title, or undefined. Case and spacing are not
// compared, so a title retyped with a capital letter or a line break still
// finds its Publication.
function publicationByTitle(publications, title) {
  const squash = (text) => String(text).toLowerCase().replace(/\s+/g, ' ').trim();
  return [...(publications?.preprints ?? []), ...(publications?.published ?? [])].find(
    (publication) => squash(publication?.title ?? '') === squash(title),
  );
}

// A News item whose day is not known is dated by its month alone, written
// year-month ("2025-10").
const isMonthOnly = (date) => /^\d{4}-\d{2}$/.test(String(date));

// A News item's date as a time, a month counting as its first day. Read as
// UTC, so the day is the day written, wherever the build runs.
const newsDateTime = (date) => new Date(`${isMonthOnly(date) ? `${date}-01` : date}T00:00:00Z`);

// What is wrong with a News item's date, or null when it is a real day
// written year-month-day or a real month written year-month: the forms the
// News page sorts by.
function dateProblem(date) {
  if (!/^\d{4}-\d{2}(-\d{2})?$/.test(String(date))) {
    return `has the date ${JSON.stringify(date)}; a date is written year-month-day, such as "2026-03-14", or year-month when the day is not known, such as "2026-03".`;
  }
  const time = newsDateTime(date);
  if (Number.isNaN(time.getTime()) || !time.toISOString().startsWith(date)) {
    return `has the date "${date}", which is not a ${isMonthOnly(date) ? 'month' : 'day'} of the calendar.`;
  }
  return null;
}

function newsProblems() {
  const { data, problem } = readData(NEWS);
  if (problem) return [problem];
  if (!Array.isArray(data)) return [`${NEWS} must be a list of News items, between [ and ].`];
  // A broken publications.json is reported by its own check; until it is
  // fixed, no related Publication can be looked up.
  const publications = readData(PUBLICATIONS).data;
  // Who has each id so far: two News items with one id would send a link from
  // Home's Upcoming Events band to the wrong one.
  const idOwners = new Map();
  return data.flatMap((entry, index) => {
    const item = entry ?? {};
    const newsItemLabel = blank(item.title) ? `News item number ${index + 1} in the list` : `the News item "${item.title}"`;
    const problems = [];
    const id = blank(item.title) ? '' : newsItemId(item.title);
    if (!blank(item.title) && !id) {
      problems.push(`${NEWS}: ${newsItemLabel} has a title with no letters or digits; the News page makes its address from them.`);
    } else if (idOwners.has(id)) {
      problems.push(`${NEWS}: ${newsItemLabel} has a title too like that of ${idOwners.get(id)}: both would have the address /news/#${id}. Change one of the titles.`);
    } else if (id) {
      idOwners.set(id, newsItemLabel);
    }
    const missing = ['date', 'type', 'title', 'summary'].filter((field) => blank(item[field]));
    if (missing.length) problems.push(`${NEWS}: ${newsItemLabel} has no ${missing.map((field) => `"${field}"`).join(' and no ')}.`);
    const date = blank(item.date) ? null : dateProblem(item.date);
    if (date) problems.push(`${NEWS}: ${newsItemLabel} ${date}`);
    if (!blank(item.type) && !Object.hasOwn(NEWS_TYPES, item.type)) {
      const types = Object.keys(NEWS_TYPES).map((type) => `"${type}"`).join(', ');
      problems.push(`${NEWS}: ${newsItemLabel} has the type ${JSON.stringify(item.type)}, which is not a News type. It is one of: ${types}.`);
    }
    const image = fileProblem(NEWS, newsItemLabel, 'image', item.image, NEWS_IMAGE_EXAMPLE, 'remove "image" to show the News item without one');
    if (image) problems.push(image);
    if (!blank(item.publication) && publications && !publicationByTitle(publications, item.publication)) {
      problems.push(`${NEWS}: ${newsItemLabel} names the related Publication "${item.publication}", but no Publication in ${PUBLICATIONS} has that title. Copy the title from there, or remove "publication".`);
    }
    return problems;
  });
}

// A content check like those above, for the Student Projects and the Past
// Projects. A Past Project is a Student Project moved to its own file once
// students have done it, so both have the same fields and the same checks.
const PROJECTS = 'src/_data/projects.json';
const PAST_PROJECTS = 'src/_data/pastProjects.json';
const PDF_EXAMPLE = 'A PDF is written like /assets/projects/name.pdf, for a file committed at src/assets/projects/name.pdf.';
const PROJECT_IMAGE_EXAMPLE = 'An image is written like /assets/images/projects/name.jpg, for a file committed at src/assets/images/projects/name.jpg.';

// `kind` names the projects in `file`, and `description` says what a
// project's description tells, both for the messages. A Student Project's
// Project Supervisors are Members, whom students contact; a Past Project's
// may also be Alumni (`withAlumni`), as it records who supervised it.
function projectProblems(file, kind, description, withAlumni) {
  const { data, problem } = readData(file);
  if (problem) return [problem];
  if (!Array.isArray(data)) return [`${file} must be a list of ${kind}s, between [ and ].`];
  // Every id a Project Supervisor may have, or null when members.json or
  // alumni.json cannot be read: its own check reports that, and every Project
  // Supervisor would wrongly fail here.
  const members = readData(MEMBERS).data;
  const alumni = withAlumni ? readData(ALUMNI).data : { people: [] };
  const knownIds =
    Array.isArray(members?.groups) && Array.isArray(alumni?.people)
      ? new Set([...membersIn(members), ...alumni.people.filter(Boolean)].map((person) => person.id).filter(Boolean))
      : null;
  const unknown = withAlumni
    ? `which is not the id of any Member in ${MEMBERS} or Alumnus in ${ALUMNI}. Check the spelling against their id there; when a Member leaves, keep their "id" in ${ALUMNI}.`
    : `which is not the id of any Member in ${MEMBERS}. A Project Supervisor must be in the lab now: check the spelling against their id there, or, if they have left, give the project another Project Supervisor or delete it.`;

  return data.flatMap((entry, index) => {
    const project = entry ?? {};
    const projectLabel = blank(project.title) ? `${kind} number ${index + 1} in the list` : `the ${kind} "${project.title}"`;
    const problems = [];
    if (blank(project.title)) problems.push(`${file}: ${projectLabel} has an empty title.`);
    if (blank(project.description)) problems.push(`${file}: ${projectLabel} has an empty description, the short text that says ${description}.`);

    const ids = project.projectSupervisors;
    // One Project Supervisor written without the brackets is the likely slip.
    if (typeof ids === 'string' && !blank(ids)) {
      problems.push(`${file}: ${projectLabel} gives its Project Supervisor as "${ids}"; write it as a list, between [ and ], even for one: "projectSupervisors": ["${ids}"].`);
    } else if (!Array.isArray(ids) || ids.length === 0) {
      problems.push(`${file}: ${projectLabel} has no Project Supervisors. List one or more Members by their id in ${MEMBERS}, between [ and ], as in "projectSupervisors": ["jane-doe"].`);
    } else {
      for (const id of ids) {
        if (blank(id)) {
          problems.push(`${file}: ${projectLabel} lists an empty Project Supervisor. Give the Member's id, or remove the empty entry.`);
        } else if (knownIds && !knownIds.has(id)) {
          problems.push(`${file}: ${projectLabel} lists the Project Supervisor "${id}", ${unknown}`);
        }
      }
    }

    const image = fileProblem(file, projectLabel, 'image', project.image, PROJECT_IMAGE_EXAMPLE, 'remove "image" to show the project without one');
    if (image) problems.push(image);

    const pdf = fileProblem(file, projectLabel, 'PDF', project.pdf, PDF_EXAMPLE, 'remove "pdf" to show no PDF link');
    if (pdf) {
      problems.push(pdf);
    } else if (project.pdf && !String(project.pdf).toLowerCase().endsWith('.pdf')) {
      // The link says "PDF", so it must lead to one.
      problems.push(`${file}: ${projectLabel} names the PDF "${project.pdf}", which is not a .pdf file. ${PDF_EXAMPLE}`);
    }
    return problems;
  });
}

// A content check like those above, for the Project Courses.
const PROJECT_COURSES = 'src/_data/projectCourses.json';

function projectCourseProblems() {
  const { data, problem } = readData(PROJECT_COURSES);
  if (problem) return [problem];
  if (!Array.isArray(data)) return [`${PROJECT_COURSES} must be a list of Project Courses, between [ and ].`];
  return data.flatMap((entry, index) => {
    const course = entry ?? {};
    const courseLabel = blank(course.title) ? `Project Course number ${index + 1} in the list` : `the Project Course "${course.title}"`;
    const problems = [];
    if (blank(course.title)) problems.push(`${PROJECT_COURSES}: ${courseLabel} has an empty title.`);
    if (blank(course.description)) problems.push(`${PROJECT_COURSES}: ${courseLabel} has an empty description, the short text that says what the course is about.`);
    // Written without quotes, 02360509 would lose its leading 0 and show as
    // a number students cannot find.
    if (typeof course.number !== 'string' || !/^\d{8}$/.test(course.number)) {
      problems.push(`${PROJECT_COURSES}: ${courseLabel} has the course number ${JSON.stringify(course.number ?? '')}; a course number is the Technion's eight digits, in quotes, as in "number": "02360509".`);
    }
    const image = fileProblem(PROJECT_COURSES, courseLabel, 'image', course.image, PROJECT_IMAGE_EXAMPLE, 'remove "image" to show the course without one');
    if (image) problems.push(image);
    return problems;
  });
}

// A content check like those above, for the banner photos the inner pages
// name in their own settings, the `bannerPhoto` in their front matter.
const BANNER_EXAMPLE = 'A banner photo is written like /assets/images/banners/name.jpg, for a file committed at src/assets/images/banners/name.jpg.';

// `pages` are Eleventy's pages, each with the settings Eleventy read for it.
function bannerPhotoProblems(pages) {
  return pages.flatMap(({ inputPath, data }) => {
    const page = inputPath.replace(/^\.\//, '');
    const photo = data.bannerPhoto ? String(data.bannerPhoto) : '';
    const file = join('src', photo);
    // Only files under src/assets/ are published, at /assets/.
    if (photo && !photo.startsWith('/assets/')) {
      return [`${page}: the page names the banner photo "${photo}", which is not under /assets/. ${BANNER_EXAMPLE}`];
    }
    if (photo && !(existsSync(file) && statSync(file).isFile())) {
      return [`${page}: the page names the banner photo "${photo}", but there is no file at ${file}. Add it there, correct the path, or remove "bannerPhoto" to show the dot grid alone.`];
    }
    return [];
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

  // Inconsistent content stops the build, so it is never published. Eleventy
  // prints the message without a stack trace (skipOriginalStack): the message
  // is the whole story for the Maintainer, and a trace would only bury it.
  eleventyConfig.on('eleventy.before', () => {
    const research = researchProblems();
    const problems = [
      ...partnerProblems(),
      ...research.problems,
      ...publicationProblems(research.areaIds),
      ...memberProblems(),
      ...alumniProblems(),
      ...newsProblems(),
      ...projectProblems(PROJECTS, 'Student Project', 'what the student will do', false),
      ...projectProblems(PAST_PROJECTS, 'Past Project', 'what the students did', true),
      ...projectCourseProblems(),
    ];
    if (problems.length) {
      const error = new Error(`The content has ${problems.length} problem(s):\n- ${problems.join('\n- ')}`);
      error.skipOriginalStack = true;
      throw error;
    }
  });

  // The banner photos are checked once Eleventy has read every page's
  // settings, which a collection is the first to see, and before it writes
  // any page. It reads them as Eleventy does, whatever form the YAML takes.
  // The collection itself, the pages with a banner photo, is not used.
  eleventyConfig.addCollection('bannerPhotos', (collections) => {
    const pages = collections.getAll();
    const problems = bannerPhotoProblems(pages);
    if (problems.length) {
      const error = new Error(`The content has ${problems.length} problem(s):\n- ${problems.join('\n- ')}`);
      error.skipOriginalStack = true;
      throw error;
    }
    return pages.filter((page) => page.data.bannerPhoto);
  });

  // Newest year first. The sort is stable, so Publications of the same year
  // keep the order they have in the file.
  const newestFirst = (items) => [...items].sort((a, b) => b.year - a.year);
  eleventyConfig.addFilter('newestFirst', newestFirst);

  // The Research Areas the site shows: those at least one Publication lists,
  // in the order of research.json, each with its Publications in the order of
  // the Publications page. The Research page and the area pages both use it,
  // so a card never leads to a page that was not built.
  eleventyConfig.addFilter('shownResearchAreas', (areas, publications) => {
    const ordered = [...newestFirst(publications.preprints), ...newestFirst(publications.published)];
    return areas
      .map((area) => ({ ...area, publications: ordered.filter((publication) => publication.researchAreas?.includes(area.id)) }))
      .filter((area) => area.publications.length);
  });

  // The content check has already stopped the build for a title that finds
  // no Publication.
  eleventyConfig.addFilter('publicationByTitle', publicationByTitle);

  eleventyConfig.addFilter('newsTypeLabel', (type) => NEWS_TYPES[type]);
  eleventyConfig.addFilter('newsItemId', newsItemId);

  // The Events whose date has not passed on the day of the build, soonest
  // first. The sort is stable, so Events of one day keep their file order.
  eleventyConfig.addFilter('upcomingEvents', (news) => {
    const today = todayAtTheLab();
    return news
      .filter((item) => item.type === 'event' && notYetPast(item.date, today))
      .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  });

  // A Publication's links, in the order its row shows them. The first is where
  // its title leads, on its row and wherever another page names it.
  eleventyConfig.addFilter('publicationLinks', (publication) =>
    [
      publication.doi && { label: 'DOI', url: `https://doi.org/${publication.doi}` },
      publication.arxiv && { label: 'arXiv', url: `https://arxiv.org/abs/${publication.arxiv}` },
      publication.pdf && { label: 'PDF', url: publication.pdf },
    ].filter(Boolean),
  );

  // "2026-03-14" → "14 March 2026", and a month alone, "2025-10" → "October
  // 2025", so a News item never shows a day nobody knows.
  eleventyConfig.addFilter('readableDate', (date) =>
    newsDateTime(date).toLocaleDateString('en-GB', {
      ...(isMonthOnly(date) ? {} : { day: 'numeric' }),
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }),
  );

  // A project names its Project Supervisors by their ids; the page needs the
  // people themselves, for their names, and whether each is a Member, whose
  // card the name leads to. The content checks have made sure every id is a
  // Member's, or, on a Past Project, an Alumnus's.
  eleventyConfig.addFilter('projectSupervisorsWithIds', (ids, members, alumni) => {
    const everyone = [
      ...membersIn(members).map((member) => ({ ...member, isMember: true })),
      ...alumni.people.filter(Boolean).map((alumnus) => ({ ...alumnus, isMember: false })),
    ];
    return ids.map((id) => everyone.find((person) => person.id === id));
  });

  return {
    dir: { input: 'src', output: '_site', includes: '_includes', data: '_data' },
    templateFormats: ['njk'],
    htmlTemplateEngine: 'njk',
  };
}
