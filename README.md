# Iban Christensen’s portfolio

A personal portfolio and online résumé with six dedicated main pages and individual project case studies. Pages are generated as static HTML from Markdown and JSON. Vite bundles the CSS and a small JavaScript module for the project filter, mobile menu, scroll progress, and motion effects.

## Run locally

Requires Git, npm, and Node.js 22.12 or later. Node.js 24 LTS is recommended.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000/). To inspect the production output, run `npm run build`, then `npm run preview` and open the URL printed by Vite.

```sh
npx playwright install chromium
npm test
```

`npm test` builds the site and tests the production output. Set `PLAYWRIGHT_EXECUTABLE_PATH` to use an installed Chromium. Screenshots go to the ignored `artifacts/` directory. Tests cover direct routes, project filters, evidence links, menu and keyboard behavior, accessible names, reduced motion, and the four requested viewports.

## Navigation

| Page | Route |
| --- | --- |
| Home / About Me | `/` |
| Education & Experience | `/experience/` |
| Leadership | `/leadership/` |
| Skills | `/skills/` |
| Projects & Ventures | `/projects/` |
| Academic Projects | `/academic-projects/` |

Each route is rendered to its own HTML file. Both project indexes link to case studies. Three previous case-study routes redirect to their replacements. The last Next Section link returns to About Me. Set `site.headshot` with an image object and `site.coursework` with categorized course lists to update those sections.

## Project structure

| Path | Purpose |
| --- | --- |
| `content/*.md` | Original copy for About, Experience, Projects, Accomplishments, Skills, Strengths, Development, and Future Direction |
| `content/site.json` | Profile, media, contact, education, experience, evidence links, and numbers |
| `content/case-studies/` | Project metadata, optional project-specific Markdown |
| `scripts/` | Page templates and static build |
| `src/` | Styles and progressive interactions |
| `public/media/` | Optimized web media and approved PDFs |
| `tests/` | Playwright browser and axe accessibility tests |

## Edit content

- Edit the Markdown paragraphs and lists in `content/`. The case study index pulls existing project bodies from the matching level-two heading in `content/projects.md`. If you rename that heading, also update its `sourceHeading` value in `content/case-studies/projects.json`.
- For a new project, add an entry to `projects.json` with a unique lowercase hyphenated `slug`, `displayTitle`, `category`, `status`, `subtitle`, and either a `sourceHeading` or a `bodyFile`. Give it a short `mark` for the cover if you have no media. Use the existing `visual` values `trek`, `reading`, `resale`, `media`, `energy`, or omit the style for a neutral cover. Set `academic: true` and add `course` for academic work. Rebuild to create its page under the relevant project index.
- A `bodyFile` is a Markdown file beside the project index. Use level-two headings for sections such as role, process, results, and future work. Add `related` for links to other project slugs and `highlights` for labeled facts. Sections appear when their content is present.
- Add `hero`, `media`, and `links` to a project as needed. Images accept `src`, `alt`, optional `width`, `height`, `srcset`, and `caption`. Video items use `type: "video"`, `src`, optional `poster`, WebVTT `captions`, and `caption`. Link items use `href`, `label`, and optional `download: true` for same-origin files. You can replace the BeReading illustration by removing its `illustration` property and adding approved screenshots to `media`.
- Add education or employment entries in `site.json`. Each entry uses `title`, `organization`, `location`, `dates`, and a Markdown `description`, with optional `responsibilities`, `achievements`, `skills`, `media`, and `links`. Omit unknown details. Leadership copy comes from `leadership.md` and supports a `leadershipMedia` gallery in `site.json`.
- Match the section headings in `skills.md` and `development.md` when adding evidence links in `site.json`. Set `statistics[].verified` to `true` only after reviewing the source. `accomplishments.md` preserves the original record, and the editable `statistics` array controls the public-facing presentation.
- Upload approved media to the matching folder under `public/media/` and refer to it by root-relative URL, such as `/media/projects/bereading/reading-log.webp`. Use WebP or AVIF for photographs and screenshots. Trim and encode local videos with a poster and captions. Keep masters and private originals outside the repository. An external video or report can be a link instead of a local file.
- Add approved contact links to `contact` in `site.json`. To turn on the résumé links, set `resume` to an object with `href` and `label` after adding the approved PDF to `public/media/documents/`. Replace the same PDF to keep the public link stable.

## Phase 3 photos and ride history

Place website-ready media under the matching `public/media/` directory. Add `src`, `alt`, `caption`, `width` and `height` to the group in `content/galleries.json`. Array order controls slide order. Video entries use `type: "video"` and can provide a poster and WebVTT captions. Preserve original files separately. Keep uncertain images marked `reviewOnly` until confirmed. These are excluded from the release artifact, but remove or relocate unapproved files before pushing to a public Git repository.

`content/phase-3.json` holds beyond-the-classroom copy, fundraising, philanthropic initiatives, and the yearly Trek entries. Add media to the matching year key or use the general gallery when the year is unconfirmed. Configure an approved PDF in `site.resume` only after review.

## GitHub Pages

The repository target is [IbanChristensen/personal-portfolio](https://github.com/IbanChristensen/personal-portfolio). Complete the [publication checklist](PUBLICATION_CHECKLIST.md) before enabling publication.

1. Confirm that the account plan supports GitHub Pages for private repositories. GitHub Pro supports Pages for a private personal repository. The published site can still be publicly accessible.
2. In the repository, select **Settings → Pages → Build and deployment → Source → GitHub Actions**.
3. When you approve publication, go to **Actions → Publish to GitHub Pages → Run workflow**. Select `main`, check the publication input, and run the workflow. Pushes alone do not start it.
4. Open the URL reported by the deployment and check the homepage, direct project routes, media, and SEO metadata.

The workflow builds with the Pages URL, which sets the asset and navigation prefix. All builds omit unverified metrics. To enable indexing after approval, set the Actions repository variable `ALLOW_INDEXING` to `true` and manually rerun the workflow. Local builds default to a root path and noindex.

See [Content and verification](CONTENT_NEEDED.md), [Media inventory and requests](ASSETS_NEEDED.md), [Development log](DEVELOPMENT_LOG.md), and [Test report](TEST_REPORT.md).

## Security and publication checks

Run `npm run test:security`, `npm test`, then `npm run check:release`. For a Pages-shaped build, supply the HTTPS project URL as `SITE_URL` and set `PUBLIC_RELEASE=true`. Regular test builds remain non-indexable. Publishing requires the manual workflow and a checked publication input. Read [SECURITY.md](SECURITY.md) for report and rollback guidance.

Once search indexing is approved, set the GitHub Actions repository variable `ALLOW_INDEXING` to `true` and run the Pages workflow from main. For Google Search Console, use the [portfolio URL-prefix property](https://ibanchristensen.github.io/personal-portfolio/), choose HTML tag verification, save only the tag’s content value as the Actions repository variable `GOOGLE_SITE_VERIFICATION`, then deploy and verify ownership. Submit [sitemap.xml](https://ibanchristensen.github.io/personal-portfolio/sitemap.xml) and use URL Inspection. A Pages project path cannot publish origin-wide crawler directives. Manage any crawler preference at the actual host’s root robots.txt.
