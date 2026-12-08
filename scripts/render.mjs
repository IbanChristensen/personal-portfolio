import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { escape, contentUrl, mediaSrcset, renderMarkdown as md } from './content-safety.mjs';
export { escape };

const content = new URL('../content/', import.meta.url);
const read = path => readFileSync(new URL(path, content), 'utf8');
const withoutTitle = value => value.replace(/^# [^\n]+\s*/, '');
const slugify = value => value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '');
const image = (asset, eager = false) => `<img src="${contentUrl(asset.src, { media: true })}" alt="${escape(asset.alt)}" ${asset.srcset ? `srcset="${mediaSrcset(asset.srcset)}" sizes="(max-width: 760px) 100vw, 75vw"` : ''} ${asset.width && asset.height ? `width="${Number(asset.width)}" height="${Number(asset.height)}"` : ''} loading="${eager ? 'eager' : 'lazy'}" decoding="async">`;
const photoCredit = asset => asset?.source ? `<figcaption class="photo-credit">${escape(asset.caption)} <a href="${contentUrl(asset.source)}">Source</a> · <a href="${contentUrl(asset.licenseUrl)}">${escape(asset.license)}</a></figcaption>` : '';
const assetLink = asset => `<a class="outline" href="${contentUrl(asset.href)}"${asset.download ? ' download' : ''}>${escape(asset.label)}</a>`;
const projectGroup = project => project.academic ? '/academic-projects/' : '/projects/';
const projectUrl = project => `${projectGroup(project)}${project.slug}/`;

function sections(value) {
  const pattern = /^## (.+)$/gm;
  const matches = [...value.matchAll(pattern)];
  return {
    introduction: withoutTitle(value.slice(0, matches[0]?.index ?? value.length)),
    entries: matches.map((match, i) => ({
      title: match[1],
      body: value.slice(match.index + match[0].length, matches[i + 1]?.index ?? value.length).trim()
    }))
  };
}

const visual = project => `
  <div class="project-art art-${escape(project.visual)}">
    ${project.hero ? image(project.hero) : `<div class="art-grid" aria-hidden="true"></div><span class="art-mark" aria-hidden="true">${escape(project.mark)}</span>`}
  </div>`;

const gallery = (assets, label = 'Project media') => {
  if (!assets?.length) return '';
  const multiple = assets.length > 1;
  return `<section class="media-gallery" data-gallery aria-label="${escape(label)}">
    ${multiple ? '<div class="gallery-controls" hidden><button type="button" data-step="-1" aria-label="Previous photo">‹</button><output aria-live="polite"></output><button type="button" data-step="1" aria-label="Next photo">›</button></div>' : ''}
    <div class="gallery-track" ${multiple ? 'tabindex="0" aria-label="Gallery slides"' : ''}>
    ${assets.map(asset => `<figure>${asset.type === 'video'
      ? `<video controls playsinline preload="none" src="${contentUrl(asset.src, { media: true })}" ${asset.poster ? `poster="${contentUrl(asset.poster, { media: true })}"` : ''}>${asset.captions ? `<track kind="captions" src="${contentUrl(asset.captions, { media: true })}" srclang="en" label="English">` : ''}</video>`
      : `<a class="gallery-image" href="${contentUrl(asset.src, { media: true })}" aria-label="Expand photo: ${escape(asset.alt)}">${image(asset)}</a>`}
      ${asset.caption ? `<figcaption>${escape(asset.caption)}</figcaption>` : ''}</figure>`).join('')}
    </div></section>`;
};

export function generate(directory, env = {}) {
  const site = JSON.parse(read('site.json'));
  const phase = JSON.parse(read('phase-3.json'));
  const galleries = JSON.parse(read('galleries.json'));
  const galleryFor = (key, label) => gallery(galleries[key]?.filter(asset => !publicRelease || !asset.reviewOnly), label);

  const files = ['about', 'leadership', 'projects', 'skills', 'strengths', 'development', 'future'];
  const copy = Object.fromEntries(files.map(file => [file, sections(read(`${file}.md`))]));
  const projects = JSON.parse(read('case-studies/projects.json')).map(project => {
    if (slugify(project.slug) !== project.slug) throw new Error(`Invalid project slug: ${project.slug}`);
    const original = copy.projects.entries.find(entry => entry.title === project.sourceHeading);
    if (!original && !project.bodyFile) throw new Error(`Missing project content: ${project.slug}`);
    return {
      ...project,
      title: project.displayTitle ?? original?.title,
      fullTitle: original?.title ?? project.displayTitle,
      body: project.bodyFile ? withoutTitle(read(`case-studies/${project.bodyFile}`)) : original.body.replace(/^Status: .+\n\s*/, '')
    };
  });
  const projectsBySlug = new Map(projects.map(project => [project.slug, project]));
  if (projectsBySlug.size !== projects.length) throw new Error('Project slugs must be unique.');
  const linksFor = ids => (ids ?? []).map(id => {
    const project = projectsBySlug.get(id);
    if (!project) throw new Error(`Unknown evidence project: ${id}`);
    return `<a class="evidence" href="${projectUrl(project)}">${escape(project.title)}</a>`;
  }).join('');
  const siteUrl = env.SITE_URL ? new URL(env.SITE_URL).href.replace(/\/+$/, '') : '';
  if (siteUrl && (!siteUrl.startsWith('https://') || /[?#]/.test(siteUrl))) {
    throw new Error('SITE_URL must be a clean HTTPS base URL.');
  }
  const base = siteUrl ? new URL(siteUrl).pathname.replace(/\/?$/, '/') : '/';
  const publicRelease = env.PUBLIC_RELEASE === 'true';
  const indexable = publicRelease && env.ALLOW_INDEXING === 'true' && Boolean(siteUrl);
  const nav = [
    ['Home / About Me', '/'], ['Education & Experience', '/experience/'],
    ['Leadership', '/leadership/'], ['Skills', '/skills/'],
    ['Projects', '/projects/'], ['Academic Projects', '/academic-projects/']
  ];
  const header = active => `
    <a class="skip" href="#main">Skip to content</a>
    <header class="header">
      <div class="progress" aria-hidden="true"></div>
      <div class="nav-shell">
        <a class="identity" href="/"><span class="monogram" aria-hidden="true">IC</span><span>${escape(site.name)}</span></a>
        <button class="menu-toggle" type="button" aria-controls="site-nav" aria-expanded="false" hidden>Menu</button>
        <nav class="nav" id="site-nav" aria-label="Main navigation">
          ${nav.map(([label, url]) => `<a href="${url}"${active === url ? ' aria-current="page"' : ''}>${escape(label)}</a>`).join('')}
        </nav>
      </div>
    </header>`;
  const contactLinks = [...site.contact, ...(site.resume ? [{ ...site.resume, download: true }] : [])];
  const footer = `<footer class="portfolio-footer">
    <section class="contact" id="contact" aria-labelledby="contact-title">
      <div class="wrap split">
        <div><h2 id="contact-title">${escape(site.contactHeading)}</h2>
        <p class="contact-location">${escape(site.location)}</p></div>
        <div class="prose"><p>${escape(site.contactText)}</p>
          <div class="contact-actions">${contactLinks.map(link => `<a class="outline" href="${contentUrl(link.href)}"${link.download ? ' download' : ''}>${link.icon === 'linkedin' ? '<span class="linkedin-icon" aria-hidden="true">in</span>' : ''}${escape(link.label)}</a>`).join('')}</div>
        </div>
      </div>
    </section>
    <div class="footer"><span>${escape(site.name)}</span><a href="#main">Back to top</a></div>
  </footer>`;
  const page = ({ title, description, path = '/', active = path, sharingImage, body, isHome = false, redirect, projectPage = false, errorPage = false }) => {
    const sharingAsset = sharingImage ?? site.socialImage ?? site.headshot?.src ?? site.hero?.src;
    const canonical = siteUrl && !errorPage ? `${siteUrl}${redirect ?? path}` : '';
    const next = nav.findIndex(([,url]) => url === path);
    const nextPage = nav[(next + 1) % nav.length];
    const personId = siteUrl ? `${siteUrl}/#person` : undefined;
    const schema = isHome ? { '@context': 'https://schema.org', '@type': 'Person', '@id': personId,
      name: site.name, url: siteUrl ? siteUrl + '/' : undefined, sameAs: site.contact.filter(item => item.href.startsWith('https://')).map(item => item.href),
      affiliation: { '@type': 'CollegeOrUniversity', name: site.education[0]?.organization } }
      : projectPage ? { '@context': 'https://schema.org', '@type': 'WebPage', name: title, url: canonical || undefined, description,
        author: { '@type': 'Person', '@id': personId, name: site.name } } : null;
    const structuredData = schema ? JSON.stringify(schema).replace(/</g, '\\u003c') : '';
    const hash = structuredData ? ` 'sha256-${createHash('sha256').update(structuredData).digest('base64')}'` : '';
    const policy = `default-src 'none'; script-src 'self'${hash}; style-src 'self'; img-src 'self'; font-src 'self'; media-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'`;
    return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  ${env.DEV_SERVER ? '' : `<meta http-equiv="Content-Security-Policy" content="${escape(policy)}">`}
  <meta name="referrer" content="strict-origin-when-cross-origin">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="icon" type="image/png" href="/favicon.png">
  <meta name="theme-color" content="#151b15">
  <title>${escape(title)}</title>
  <meta name="description" content="${escape(description)}">
  ${redirect ? `<meta http-equiv="refresh" content="0; url=${escape(base + redirect.slice(1))}">` : ''}
  <meta name="robots" content="${indexable && !redirect && !errorPage ? 'index, follow' : 'noindex, nofollow'}">
  ${env.GOOGLE_SITE_VERIFICATION && publicRelease && isHome ? `<meta name="google-site-verification" content="${escape(env.GOOGLE_SITE_VERIFICATION)}">` : ''}
  <meta property="og:title" content="${escape(title)}">
  <meta property="og:description" content="${escape(description)}">
  <meta property="og:type" content="${nav.some(([,url]) => url === path) ? 'website' : 'article'}">
  <meta name="twitter:card" content="${siteUrl && sharingAsset ? 'summary_large_image' : 'summary'}">
  ${canonical ? `<link rel="canonical" href="${escape(canonical)}"><meta property="og:url" content="${escape(canonical)}">` : ''}
  ${siteUrl && sharingAsset ? `<meta property="og:image" content="${escape(new URL(sharingAsset.replace(/^\//, ''), siteUrl + '/').href)}">` : ''}
  ${structuredData ? `<script type="application/ld+json">${structuredData}</script>` : ''}
  <link rel="stylesheet" href="/src/style.css">
  <script type="module" src="/src/client.js"></script>
</head>
<body class="${isHome ? 'home' : 'case'}">
${header(active)}
<main id="main" tabindex="-1">${body}
${next >= 0 ? `<div class="wrap next-section"><a class="button" href="${nextPage[1]}">Next Section <span>${escape(nextPage[0])}</span></a></div>` : ''}</main>
${footer}
</body>
</html>`;
  };

  const timeline = items => items.map(item => `<article class="timeline-item career-entry">
    <p class="timeline-date">${escape(item.dates)}</p><h3>${escape(item.title)}</h3>
    <div class="timeline-copy"><p class="org">${escape(item.organization)} <span>${escape(item.location)}</span></p>
    ${md(item.description)}
    ${item.gem ? `<section class="gem-summary" aria-label="Global Energy Management specialization">
      <p>${escape(item.gem.description)}</p><p><a href="${contentUrl(item.gem.url)}">Explore the GEM Track at UH Bauer</a></p>
    </section>` : ''}
    ${item.responsibilities?.length ? `<ul>${item.responsibilities.map(text => `<li>${escape(text)}</li>`).join('')}</ul>` : ''}
    ${item.achievements?.length ? `<ul>${item.achievements.map(text => `<li>${escape(text)}</li>`).join('')}</ul>` : ''}
    ${item.skills?.length ? `<p>${item.skills.map(escape).join(' · ')}</p>` : ''}
    ${gallery(item.media)}
    ${(item.links ?? []).map(assetLink).join('')}
    </div></article>`).join('');

  const home = `
    <section class="hero" id="home" aria-labelledby="hero-title">
      ${site.hero?.src ? `<img class="hero-image" src="${contentUrl(site.hero.src, { media: true })}" alt="" ${site.hero.srcset ? `srcset="${mediaSrcset(site.hero.srcset)}" sizes="100vw"` : ''} fetchpriority="high" decoding="async">` : ''}
      <div class="hero-shade"></div>
      <div class="hero-inner wrap">
        <div class="hero-copy">
        <p class="eyebrow hero-kicker">${escape(site.name)}</p>
        <h1 id="hero-title">${escape(site.headline)}</h1>
        <p class="hero-intro">${escape(site.introduction)}</p>
        <div class="hero-actions"><a class="button primary" href="/projects/">Explore my work</a></div>
        </div>${site.headshot ? `<figure class="hero-portrait">${image(site.headshot, true)}</figure>` : ''}
      </div>
      <div class="hero-foot wrap"><span>${escape(site.location)}</span>${site.hero?.credit ? `<span>${escape(site.hero.credit)}</span>` : ''}</div>
    </section>
    <section class="section about wrap" id="about" aria-labelledby="about-title">
      <div class="section-heading"><h2 id="about-title">About <em>me.</em></h2></div>
      <div class="prose">${md(copy.about.introduction)}${gallery(site.profileMedia)}</div>
    </section>
    <section class="section strengths" aria-labelledby="strengths-title"><div class="wrap">
      <div class="section-heading"><p class="eyebrow">CliftonStrengths</p><h2 id="strengths-title">How I think <em>&amp; work.</em></h2></div>
      <div class="strength-list">${copy.strengths.entries.map((entry,i) => `<details class="strength-item"${i === 0 ? ' open' : ''}><summary>${escape(entry.title)}<span class="plus" aria-hidden="true"></span></summary>${md(entry.body)}</details>`).join('')}</div>
    </div></section>
    <section class="section development wrap split" aria-labelledby="development-title"><div class="section-heading"><h2 id="development-title">What I’m <em>learning.</em></h2></div>
      <div class="development-list">${copy.development.entries.map(entry => `<article><h3>${escape(entry.title)}</h3><div class="prose">${md(entry.body)}</div><div class="evidence-links">${linksFor(site.developmentEvidence[entry.title])}</div></article>`).join('')}</div>
    </section>

`;
  const interests = `<section class="section wrap split personal-interests" aria-labelledby="interests-title">
    <div class="section-heading"><h2 id="interests-title">Beyond the <em>classroom.</em></h2><div class="prose">${md(phase.interests)}</div></div>
    ${galleryFor('about/backpacking', 'Backpacking photos')}
  </section>`;
  const future = `
    <section class="section future" aria-labelledby="future-title"><div class="wrap split"><div class="section-heading"><p class="eyebrow">Future direction</p><h2 id="future-title">Looking <em>ahead.</em></h2></div><div class="prose">${md(copy.future.introduction)}</div></div></section>
`;
  const listing = (items, title, filters = false) => `
    <section class="section projects portfolio-list" aria-labelledby="projects-title">
      <div class="wrap"><div class="project-heading"><div class="section-heading"><h1 id="projects-title">${escape(title)}</h1></div>
      ${filters ? `<div class="filters" hidden aria-label="Filter projects" role="group">${['All projects', ...new Set(items.map(project => project.category))].map((label, i) => `<button type="button" data-filter="${i ? escape(label) : 'all'}" aria-pressed="${i === 0}">${escape(label)}</button>`).join('')}</div>` : ''}</div>
      <p class="sr-only" aria-live="polite" id="filter-status"></p>
      <div class="project-grid">${items.map(project => `<article class="project-card" data-category="${escape(project.category)}">
        <a href="${projectUrl(project)}">${visual(project)}<div class="card-content"><p>${escape(project.course ?? project.category)} <span>·</span> ${escape(project.status)}</p><h2>${escape(project.title)}</h2><div>${escape(project.subtitle)}</div><span class="case-cta">Read case study</span></div></a>
      </article>`).join('')}</div></div>
    </section>
`;
  const skills = `
    <section class="section skills wrap split" id="skills" aria-labelledby="skills-title">
      <div class="section-heading"><h1 id="skills-title">Skills</h1></div>
      <div>${copy.skills.entries.map(entry => {
        const evidence = site.skillsEvidence[entry.title];
        return `<details class="skill-item" open><summary><span>${escape(entry.title)}<small>${escape(evidence?.type)}</small></span><span class="plus" aria-hidden="true"></span></summary><div class="prose">${md(entry.body)}<div class="evidence-links">${linksFor(evidence?.projects)}${(evidence?.links ?? []).map(assetLink).join('')}</div></div></details>`;
      }).join('')}</div>
    </section>
`;
  const experience = `
    <section class="wrap section inner-page">
      <h1>Education &amp; Experience</h1>
      <section class="record-section" aria-labelledby="education-title">
        <h2 id="education-title">Education</h2>
        <div class="education-feature"><div>${timeline(site.education)}</div>
        ${site.education[0]?.image ? `<figure class="education-photo">${image(site.education[0].image)}${photoCredit(site.education[0].image)}</figure>` : ''}</div>
        <div class="honors" id="honors"><h3>Honors &amp; Awards</h3><ul>${site.honors.map(item => `<li><strong>${escape(item.title)}</strong>${item.dates ? ` <span>· ${escape(item.dates)}</span>` : ''}</li>`).join('')}</ul></div>
        <h3 class="coursework-title">Relevant coursework</h3>
        <div class="course-grid">${site.coursework.map((group, index) => `<article${index < 2 ? ' class="course-priority"' : ''}><h4>${escape(group.title)}</h4>
          <ul>${group.courses.map(course => {
            const project = projectsBySlug.get(group.courseProjects?.[course]);
            return `<li>${escape(course)}${project ? `<a class="course-evidence" href="${projectUrl(project)}">${escape(project.title)}</a>` : ''}</li>`;
          }).join('')}</ul></article>`).join('')}</div>
      </section>
      <section class="record-section" id="professional-experience" aria-labelledby="work-title">
        <h2 id="work-title">Professional experience</h2>
        ${timeline(site.experience)}
      </section>
    </section>`;
  const leadershipMedia = {
    'Chapter President': 'leadership/president',
    'Archegos Award for Chapter Excellence': 'leadership/awards',
    'Recruitment and Organizational Growth': 'leadership/recruitment',
    'College of Chapters': 'leadership/development'
  };
  const leadership = `
    <section class="wrap section inner-page leadership-page">
      <div class="section-heading"><h1>Leadership</h1><p class="section-note">${escape(site.leadershipOrganization)} · ${escape(site.leadershipChapter)}</p></div>
      ${copy.leadership.entries.map(entry => {
        const award = entry.title === 'Archegos Award for Chapter Excellence';
        const paragraphs = award && !publicRelease && phase.awardPending ? entry.body + '\n\n' + phase.awardPending : entry.body;
        return `<article class="record-section leadership-feature ${award ? 'award-feature' : ''}" id="${slugify(entry.title)}">
          <div><h2>${escape(entry.title)}</h2><div class="prose">${md(paragraphs)}
            ${award && !publicRelease && phase.awardPending ? '<p class="review-note">Consecutive IFC distinction and award years pending confirmation.</p>' : ''}
          </div></div>${galleryFor(leadershipMedia[entry.title], entry.title + ' photos')}
        </article>`;
      }).join('')}
      <section class="record-section giving" id="philanthropy-and-community-impact">
        <h2>Philanthropy &amp; Community Impact</h2>
        ${phase.initiatives.filter(item => !publicRelease || !item.reviewOnly).map(item => `<article class="leadership-feature">
          <div><h3>${escape(item.title)}</h3><div class="prose">${md(item.body)}${item.href ? `<a class="outline" href="${contentUrl(item.href)}">Explore Trek for Troops</a>` : ''}
          ${item.reviewOnly ? '<p class="review-note">Initiative details and photo association pending confirmation.</p>' : ''}</div></div>
          ${item.href ? `<a href="${contentUrl(item.href)}" class="trek-preview">${image(projectsBySlug.get('trek-for-troops').hero)}</a>` : galleryFor(item.gallery, item.title + ' photos')}
        </article>`).join('')}
      </section>
    </section>`;
  const rideHistory = `<section class="section wrap ride-history" data-ride-history aria-labelledby="rides-title">
    <div class="section-heading"><h2 id="rides-title">Trek for Troops rides</h2></div>
    <div class="ride-tabs" role="group" aria-label="Ride year" hidden>${phase.rides.map(ride => `<button type="button" data-year="${ride.year}" aria-controls="ride-${ride.year}" aria-pressed="false">${ride.year}</button>`).join('')}</div>
    ${phase.rides.map(ride => `<article class="ride-panel leadership-feature" data-ride="${ride.year}" id="ride-${ride.year}" aria-labelledby="destination-${ride.year}">
      <div><p class="eyebrow">${ride.year}</p><h3 id="destination-${ride.year}">${escape(ride.destination)}</h3>
      <p class="ride-chapter">${escape(ride.subtitle)}</p><p class="ride-distance">${escape(ride.distance)} · ${escape(ride.occasion)}</p><div class="prose">${md(ride.body)}</div></div>
      ${galleryFor('projects/trek-for-troops/' + ride.year, ride.year + ' Trek photos') || '<p class="section-note">Ride photos will be added when available.</p>'}
    </article>`).join('')}
    <section class="trek-skills" aria-labelledby="trek-skills-title"><h3 id="trek-skills-title">Skills behind the rides</h3>
      <ul>${phase.trekSkills.map(skill => `<li>${escape(skill)}</li>`).join('')}</ul>
    </section>
  </section>`;
  const impact = phase.impact;
  const amount = `${impact.prefix}${new Intl.NumberFormat('en-US').format(impact.value)}${impact.suffix}`;
  const trekImpact = `<section class="impact trek-impact"><div class="wrap">
    <strong class="metric-number"><span class="sr-only">${escape(amount)}</span><span aria-hidden="true" data-count="${impact.value}" data-prefix="${escape(impact.prefix)}" data-suffix="${escape(impact.suffix)}">${escape(amount)}</span></strong>
    <div><h2>${escape(impact.label)}</h2><p>${escape(impact.context)}</p></div>
  </div></section>`;
  const pages = new Map([
    ['/', page({ title: `${site.name} — Finance & Energy Portfolio`, description: site.description, isHome: true, body: home + interests + future })]
  ]);
  const mainPages = [
    ['/experience/', 'Education & Experience', 'Finance education, energy coursework, and accounting experience.', experience],
    ['/leadership/', 'Leadership', 'Sigma Nu chapter leadership and Trek for Troops philanthropy.', leadership],
    ['/skills/', 'Skills', 'Professional, academic, self-taught, and developing skills.', skills],
    ['/projects/', 'Projects & Ventures', 'Independent ventures, creative work, and philanthropy.', listing(projects.filter(project => !project.academic), 'Projects & Ventures', true)],
    ['/academic-projects/', 'Academic Projects', 'University research and case studies in energy, business, risk, and ethics.', listing(projects.filter(project => project.academic), 'Academic Projects')]
  ];
  for (const [path, title, description, body] of mainPages) {
    pages.set(path, page({ path, title: `${title} — ${site.name}`, description, body }));
  }
  for (const project of projects) {
    const trek = project.slug === 'trek-for-troops';
    const facts = project.course ? [{label: 'Course', value: project.course}, {label: 'Term', value: project.status}] : project.highlights;
    const highlights = facts?.length ? `<dl class="case-facts">${facts.map(item =>
      `<div><dt>${escape(item.label)}</dt><dd>${escape(item.value)}</dd></div>`).join('')}</dl>` : '';
    const diagram = project.illustration ? `<figure class="case-illustration">
      <div class="phone-preview" aria-hidden="true"><div class="phone-cap"></div><strong>${escape(project.mark)}</strong>
      ${project.illustration.steps.map(step => `<span>${escape(step)}</span>`).join('')}</div>
      <figcaption>${escape(project.illustration.caption)}</figcaption></figure>` : '';
    const path = projectUrl(project);
    pages.set(path, page({
      title: `${project.title} — ${site.name}`, description: project.subtitle, path, active: projectGroup(project),
      sharingImage: project.hero?.src, projectPage: true,
      body: `<section class="case-top"><div class="wrap"><a class="back-link" href="${projectGroup(project)}">${project.academic ? 'Academic Projects' : 'Projects &amp; Ventures'}</a>
        <p class="eyebrow">${escape(project.category)} · ${escape(project.status)}</p>
        <h1>${escape(project.title)}</h1><p class="case-subtitle">${escape(project.subtitle)}</p>
        <figure class="case-cover">${visual(project)}${photoCredit(project.hero)}</figure>
        ${highlights}
      </div></section>
      <div class="section wrap case-body"><div class="section-heading"><p class="eyebrow">Case study</p><h2>${escape(project.overviewTitle ?? 'Overview')}</h2>${project.fullTitle !== project.title ? `<p class="section-note">${escape(project.fullTitle)}</p>` : ''}</div>
      <div class="prose">${md(project.body)}${diagram}${gallery(project.media)}<div class="evidence-links">${(project.links ?? []).map(assetLink).join('')}</div></div></div>
      ${trek ? trekImpact + rideHistory : ''}
      ${project.related?.length ? `<section class="wrap related"><h2>Related projects</h2><div class="evidence-links">${linksFor(project.related)}</div></section>` : ''}`
    }));
  }
  const aliases = {
    '/projects/resale/': '/projects/secondhand-market-analytics/',
    '/projects/creative-media/': '/projects/digital-storytelling/',
    '/projects/argentina-energy/': '/academic-projects/argentina-energy/'
  };
  for (const [path, redirect] of Object.entries(aliases)) {
    pages.set(path, page({ path, redirect, title: 'Project moved', description: 'This case study has a new address.',
      body: `<section class="section wrap not-found"><h1>Project moved</h1><a href="${redirect}">Open the case study</a></section>` }));
  }
  pages.set('/404/', page({ path: '/404/', errorPage: true, title: `Page unavailable — ${site.name}`, description: 'The requested portfolio page is unavailable.', body: '<section class="section wrap not-found"><h1>Page unavailable</h1><a class="text-link" href="/">Return home</a></section>' }));

  const inputs = {};
  for (const [path, html] of pages) {
    const file = path === '/404/' ? `${directory}/404.html` : `${directory}${path}index.html`;
    mkdirSync(file.slice(0, file.lastIndexOf('/')), { recursive: true });
    writeFileSync(file, html);
    inputs[slugify(path.replace(/^\//, '')) || 'home'] = file;
  }
  return { inputs, reviewMedia: publicRelease ? Object.values(galleries).flat().filter(asset => asset.reviewOnly).map(asset => contentUrl(asset.src, { media: true })) : [], aliases: Object.keys(aliases), base, routes: [...pages.keys()].filter(path => path !== '/404/'), siteUrl, indexable };
}
