# Iban Christensen’s portfolio

A personal portfolio and online résumé with a scrolling homepage and individual project case studies. Pages are generated as static HTML from Markdown and JSON. Vite bundles the CSS and a small JavaScript module for the project filter, mobile menu, scroll progress, and motion effects.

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
- For a new project, add an entry to `projects.json` with a unique lowercase hyphenated `slug`, `displayTitle`, `category`, `status`, `subtitle`, and either a `sourceHeading` or a `bodyFile`. Give it a short `mark` for the cover if you have no media. Use the existing `visual` values `trek`, `reading`, `resale`, `media`, `energy`, and `nfc`, or omit the style for a neutral cover. Rebuild to create its page and filter category.
- A `bodyFile` is a Markdown file beside the project index. Use level-two headings for sections such as role, process, results, and future work. Add `related` for links to other project slugs and `highlights` for labeled facts. Sections appear when their content is present.
- Add `hero`, `media`, and `links` to a project as needed. Images accept `src`, `alt`, optional `width`, `height`, `srcset`, and `caption`. Video items use `type: "video"`, `src`, optional `poster`, WebVTT `captions`, and `caption`. Link items use `href`, `label`, and optional `download: true` for same-origin files. You can replace the BeReading illustration by removing its `illustration` property and adding approved screenshots to `media`.
- Add education or employment entries in `site.json`. Each entry uses `title`, `organization`, `location`, `dates`, and a Markdown `description`, with optional `responsibilities`, `achievements`, `skills`, `media`, and `links`. Omit unknown details. Leadership copy comes from `experience.md` and supports a `leadershipMedia` gallery in `site.json`.
- Match the section headings in `skills.md` and `development.md` when adding evidence links in `site.json`. Set `statistics[].verified` to `true` only after reviewing the source. `accomplishments.md` preserves the original record, and the editable `statistics` array controls the public-facing presentation.
- Upload approved media to the matching folder under `public/media/` and refer to it by root-relative URL, such as `/media/projects/bereading/reading-log.webp`. Use WebP or AVIF for photographs and screenshots. Trim and encode local videos with a poster and captions. Keep masters and private originals outside the repository. An external video or report can be a link instead of a local file.
- Add approved contact links to `contact` in `site.json`. To turn on the résumé links, set `resume` to an object with `href` and `label` after adding the approved PDF to `public/media/documents/`. Replace the same PDF to keep the public link stable.

## GitHub and Vercel

The repository target is [IbanChristensen/personal-portfolio](https://github.com/IbanChristensen/personal-portfolio). Review the local commits and run the [publication checklist](PUBLICATION_CHECKLIST.md) before pushing to this public repository or deploying.

After approval, import this repository into Vercel and select Node 24.x. The checked-in `vercel.json` sets the build to `npm run build` and the output to `dist`. Case study pages have their own static HTML files and support direct navigation. Use an approved domain and set these Vercel variables for the **Production** environment:

| Variable | Purpose |
| --- | --- |
| `PUBLIC_RELEASE=true` | Omit preview-only statistics unless they are verified |
| `SITE_URL=https://your-approved-domain.example` | Enable canonical URLs, social image URLs, and sitemap entries |
| `ALLOW_INDEXING=true` | Enable search indexing after release approval and domain confirmation |
| `GOOGLE_SITE_VERIFICATION` | Optional token for Search Console |

Defaults are for private review and emit `noindex, nofollow`. This setting does not restrict access. Keep deployment protection enabled for any review deployment. Verify canonical URLs, 404s, PDF download, media, and direct case study links on the final Vercel host before announcing the site.

See [Content and verification](CONTENT_NEEDED.md), [Media inventory and requests](ASSETS_NEEDED.md), [Development log](DEVELOPMENT_LOG.md), and [Test report](TEST_REPORT.md).
