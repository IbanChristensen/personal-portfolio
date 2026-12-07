import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { marked } from 'marked';

const content = new URL('../content/', import.meta.url);
const read = path => readFileSync(new URL(path, content), 'utf8');
export const escape = value => String(value ?? '').replace(/[&<>"']/g, char =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const md = value => marked.parse(value.trim());
const withoutTitle = value => value.replace(/^# [^\n]+\s*/, '');
const slugify = value => value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '');
const image = (asset, eager = false) => `<img src="${escape(asset.src)}" alt="${escape(asset.alt)}" ${asset.srcset ? `srcset="${escape(asset.srcset)}" sizes="(max-width: 760px) 100vw, 75vw"` : ''} ${asset.width && asset.height ? `width="${Number(asset.width)}" height="${Number(asset.height)}"` : ''} loading="${eager ? 'eager' : 'lazy'}" decoding="async">`;
const assetLink = asset => `<a class="outline" href="${escape(asset.href)}"${asset.download ? ' download' : ''}>${escape(asset.label)}</a>`;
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

const gallery = assets => (assets?.length ? `<section class="case-gallery" aria-label="Project media">
  ${assets.map(asset => `<figure>${asset.type === 'video'
    ? `<video controls playsinline preload="none" src="${escape(asset.src)}" ${asset.poster ? `poster="${escape(asset.poster)}"` : ''}>${asset.captions ? `<track kind="captions" src="${escape(asset.captions)}" srclang="en" label="English">` : ''}</video>`
    : image(asset)}${asset.caption ? `<figcaption>${escape(asset.caption)}</figcaption>` : ''}</figure>`).join('')}
  </section>` : '');

export function generate(directory, env = {}) {
  const site = JSON.parse(read('site.json'));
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
  const footer = `<footer class="footer"><span>${escape(site.name)} <span class="footer-divider">/</span> ${escape(site.location)}</span>
    <div class="footer-links">${[...site.contact, ...(site.resume ? [{ ...site.resume, download: true }] : [])].map(assetLink).join('')}<a href="#main">Back to top</a></div></footer>`;
  const page = ({ title, description, path = '/', active = path, sharingImage, body, isHome = false, redirect }) => {
    const sharingAsset = sharingImage ?? site.socialImage ?? site.hero?.src;
    const canonical = siteUrl ? `${siteUrl}${redirect ?? path}` : '';
    const next = nav.findIndex(([,url]) => url === path);
    const nextPage = nav[(next + 1) % nav.length];
    const schema = isHome ? { '@context': 'https://schema.org', '@type': 'Person', name: site.name,
      ...(siteUrl ? { url: siteUrl } : {}), affiliation: { '@type': 'CollegeOrUniversity', name: site.education[0]?.organization } } : null;
    return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="icon" type="image/png" href="/favicon.png">
  <meta name="theme-color" content="#151b15">
  <title>${escape(title)}</title>
  <meta name="description" content="${escape(description)}">
  ${redirect ? `<meta http-equiv="refresh" content="0; url=${escape(base + redirect.slice(1))}">` : ''}
  <meta name="robots" content="${indexable && !redirect ? 'index, follow' : 'noindex, nofollow'}">
  ${env.GOOGLE_SITE_VERIFICATION && publicRelease ? `<meta name="google-site-verification" content="${escape(env.GOOGLE_SITE_VERIFICATION)}">` : ''}
  <meta property="og:title" content="${escape(title)}">
  <meta property="og:description" content="${escape(description)}">
  <meta property="og:type" content="${nav.some(([,url]) => url === path) ? 'website' : 'article'}">
  <meta name="twitter:card" content="${siteUrl && sharingAsset ? 'summary_large_image' : 'summary'}">
  ${canonical ? `<link rel="canonical" href="${escape(canonical)}"><meta property="og:url" content="${escape(canonical)}">` : ''}
  ${siteUrl && sharingAsset ? `<meta property="og:image" content="${escape(new URL(sharingAsset.replace(/^\//, ''), siteUrl + '/').href)}">` : ''}
  ${schema ? `<script type="application/ld+json">${JSON.stringify(schema).replace(/</g, '\\u003c')}</script>` : ''}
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
    ${item.responsibilities?.length ? `<ul>${item.responsibilities.map(text => `<li>${escape(text)}</li>`).join('')}</ul>` : ''}
    ${item.achievements?.length ? `<ul>${item.achievements.map(text => `<li>${escape(text)}</li>`).join('')}</ul>` : ''}
    ${item.skills?.length ? `<p>${item.skills.map(escape).join(' · ')}</p>` : ''}
    ${gallery(item.media)}
    ${(item.links ?? []).map(assetLink).join('')}
    </div></article>`).join('');

  const renderedStatistics = site.statistics.filter(stat => stat.verified === true);
  const statistics = renderedStatistics.length ? `<section class="impact" aria-labelledby="impact-title">
    <div class="wrap"><div class="impact-heading"><h2 id="impact-title">Accomplishments in numbers</h2></div>
    <div class="metrics">${renderedStatistics.map(stat => {
      const formatted = `${stat.prefix ?? ''}${new Intl.NumberFormat('en-US').format(stat.value)}${stat.suffix ?? ''}`;
      return `<div class="metric"><strong class="metric-number"><span class="sr-only">${escape(formatted)}</span><span aria-hidden="true" data-count="${Number(stat.value)}" data-prefix="${escape(stat.prefix)}" data-suffix="${escape(stat.suffix)}">${escape(formatted)}</span></strong><span>${escape(stat.label)}</span><small>${escape(stat.context)}</small></div>`;
    }).join('')}</div></div></section>` : '';
  const home = `
    <section class="hero" id="home" aria-labelledby="hero-title">
      ${site.hero?.src ? `<img class="hero-image" src="${escape(site.hero.src)}" alt="" ${site.hero.srcset ? `srcset="${escape(site.hero.srcset)}" sizes="100vw"` : ''} fetchpriority="high" decoding="async">` : ''}
      <div class="hero-shade"></div>
      <div class="hero-inner wrap">
        <p class="eyebrow hero-kicker">${escape(site.name)}</p>
        <h1 id="hero-title">${escape(site.headline)}</h1>
        <p class="hero-intro">${escape(site.introduction)}</p>
        <div class="hero-actions"><a class="button primary" href="/projects/">Explore my work</a></div>
      </div>
      <div class="hero-foot wrap"><span>${escape(site.location)}</span>${site.hero?.credit ? `<span>${escape(site.hero.credit)}</span>` : ''}</div>
    </section>
    <section class="section about wrap" id="about" aria-label="About Iban Christensen">
      ${site.headshot ? image(site.headshot) : ''}<div class="prose">${md(copy.about.introduction)}${gallery(site.profileMedia)}</div>
    </section>
    <section class="section strengths" aria-labelledby="strengths-title"><div class="wrap">
      <div class="section-heading"><p class="eyebrow">CliftonStrengths</p><h2 id="strengths-title">How I think <em>&amp; work.</em></h2></div>
      <div class="strength-list">${copy.strengths.entries.map((entry,i) => `<details class="strength-item"${i === 0 ? ' open' : ''}><summary>${escape(entry.title)}<span class="plus" aria-hidden="true"></span></summary>${md(entry.body)}</details>`).join('')}</div>
    </div></section>
    <section class="section development wrap split" aria-labelledby="development-title"><div class="section-heading"><h2 id="development-title">What I’m <em>learning.</em></h2></div>
      <div class="development-list">${copy.development.entries.map(entry => `<article><h3>${escape(entry.title)}</h3><div class="prose">${md(entry.body)}</div><div class="evidence-links">${linksFor(site.developmentEvidence[entry.title])}</div></article>`).join('')}</div>
    </section>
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
        ${timeline(site.education)}
        <h3 class="coursework-title">Relevant coursework</h3>
        <div class="course-grid">${site.coursework.map(group => `<article><h4>${escape(group.title)}</h4>
          <ul>${group.courses.map(course => `<li>${escape(course)}</li>`).join('')}</ul>
          <div class="evidence-links">${linksFor(group.projects)}</div></article>`).join('')}</div>
      </section>
      <section class="record-section" id="professional-experience" aria-labelledby="work-title">
        <h2 id="work-title">Professional experience</h2>
        ${timeline(site.experience)}
      </section>
    </section>`;
  const leadership = `
    <section class="wrap section inner-page leadership-page">
      <div class="section-heading"><h1>Leadership</h1><p class="section-note">${escape(site.leadershipOrganization)} · ${escape(site.leadershipChapter)}</p></div>
      ${copy.leadership.entries.map(entry => `<article class="record-section split"><h2>${escape(entry.title)}</h2><div class="prose">${md(entry.body)}
        ${entry.title === 'Philanthropy' ? `<p>The team rides in support of the Wounded Warrior Project.</p><a class="outline" href="/projects/trek-for-troops/">Explore Trek for Troops</a>` : ''}
        </div></article>`).join('')}
      ${gallery(site.leadershipMedia)}
    </section>${statistics}`;
  const pages = new Map([
    ['/', page({ title: `${site.name} — Portfolio`, description: site.description, isHome: true, body: home })]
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
    let body = project.body;
    let rides = '';
    if (trek) {
      const pattern = /Our journeys have included:\s*\n((?:- .+\n?)+)/;
      const rideSource = body.match(pattern);
      if (rideSource) {
        const rideList = rideSource[1].trim().split('\n').map(line => line.replace(/^- /, ''));
        rides = `<section class="case-rides"><h2>Trek for Troops rides</h2><p>Team milestones from the project account. Route distances are approximate where indicated.</p><ol>${rideList.map(ride => `<li>${escape(ride)}</li>`).join('')}</ol></section>`;
        body = body.replace(pattern, '');
      }
    }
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
      sharingImage: project.hero?.src,
      body: `<section class="case-top"><div class="wrap"><a class="back-link" href="${projectGroup(project)}">${project.academic ? 'Academic Projects' : 'Projects &amp; Ventures'}</a>
        <p class="eyebrow">${escape(project.category)} · ${escape(project.status)}</p>
        <h1>${escape(project.title)}</h1><p class="case-subtitle">${escape(project.subtitle)}</p>
        ${visual(project)}
        ${highlights}
      </div></section>
      <div class="section wrap case-body"><div class="section-heading"><p class="eyebrow">Case study</p><h2>${escape(project.overviewTitle ?? 'Overview')}</h2>${project.fullTitle !== project.title ? `<p class="section-note">${escape(project.fullTitle)}</p>` : ''}</div>
      <div class="prose">${md(body)}${rides}${diagram}${gallery(project.media)}<div class="evidence-links">${(project.links ?? []).map(assetLink).join('')}</div></div></div>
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
  pages.set('/404/', page({ title: `Page unavailable — ${site.name}`, description: 'The requested portfolio page is unavailable.', body: '<section class="section wrap not-found"><h1>Page unavailable</h1><a class="text-link" href="/">Return home</a></section>' }));

  const inputs = {};
  for (const [path, html] of pages) {
    const file = path === '/404/' ? `${directory}/404.html` : `${directory}${path}index.html`;
    mkdirSync(file.slice(0, file.lastIndexOf('/')), { recursive: true });
    writeFileSync(file, html);
    inputs[slugify(path.replace(/^\//, '')) || 'home'] = file;
  }
  return { inputs, aliases: Object.keys(aliases), base, routes: [...pages.keys()].filter(path => path !== '/404/'), siteUrl, indexable };
}
