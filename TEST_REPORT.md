# Test report

## Results

The production build succeeded on Node 24.22.3 with Vite 8.4.0. It produced a homepage, six static case study pages, a 404 page, bundled assets, robots.txt, and sitemap.xml. The generated output occupies about 668 KiB on disk. The shared JavaScript and CSS are about 1.3 kB and 4.8 kB gzipped, respectively. The responsive hero image variants are about 78 KiB and 296 KiB on disk.

`PLAYWRIGHT_EXECUTABLE_PATH=/usr/bin/chromium npm test` passed all 12 tests using Chromium 156 on the production output.

| Check | Result |
| --- | --- |
| Screenshot viewport coverage | 1920×1080 desktop, 1440×900 laptop, 768×1024 tablet, 390×844 mobile. Checked document width, hero image loading, and browser errors at each size. |
| Visual inspection | Reviewed desktop and mobile hero, full homepage composition, tablet introduction, project grid, and mobile case study. Refined image transfer sizes, project details, section capture, and mobile navigation. |
| Navigation and history | Desktop anchors, mobile menu, skip link, Escape, keyboard focus, direct project URLs, case study refresh, browser back and forward, and custom 404 passed. |
| Project exploration | Category filters, all project pages, related project links, and ride milestones passed. |
| Skills and timeline | Disclosure controls and evidence links passed. |
| Motion and progressive enhancement | Counter reaches its final value, reduced motion keeps figures static, and readable content and project navigation work with JavaScript disabled. |
| Automated accessibility | Axe WCAG 2.0 and 2.1 A/AA checks returned no violations on the homepage, the homepage with the mobile menu expanded, and the Trek for Troops case study. An accessible-name issue in the initial run was corrected and retested. |
| Privacy and release mode | Default page is noindex and contains no email or PDF download. A configured release-generation check confirmed canonical URLs and indexing, and verified that unapproved statistics are omitted. The production output contains no résumé PDF. |
| Cloud preview | Verified the homepage and BeReading links against the Cloud HTTP preview host. An unauthenticated request to the external portal returned 401, as expected for an owner-only preview. The separate Sites browser relay did not become available. Visual inspection used Playwright captures. |

Screenshots are in the local `artifacts/` directory. The directory contains one full-page and hero screenshot at each viewport, and project gallery and Trek for Troops screenshots at laptop and mobile sizes.

## Coverage still pending

The run covered Chromium. Safari, Firefox, screen-reader usability, Lighthouse, field Core Web Vitals, and the final Vercel host remain unverified. There are no public project videos, résumé download, or contact links to exercise. Retest those when approved media and links are added.

## GitHub Pages migration

All 12 Chromium tests passed again after the migration. A release build for the `/personal-portfolio/` base verified local links, media URLs, and asset URLs across all eight generated HTML files. The sitemap used the expected project-site prefix, and unverified counters were omitted. The production workflow has a manual publication input and was not run.

## Phase 2 multipage revision

- Production and preview builds succeeded. Output includes six main pages, eight case studies, three legacy route fallbacks, and a custom 404.
- The updated Playwright suite passed all 12 tests in Chromium. Coverage includes primary and Next Section links, the shared footer, project filters, every case study, skills evidence, direct visits, refresh, browser history, the removed route, keyboard controls, reduced motion, and browsing with JavaScript disabled.
- Browser captures were generated at 1440 × 900 and 390 × 844. The suite also checked layout at 768 × 1024. Inspected the desktop and mobile introduction, professional layout, and academic project index. Refined the work grid and removed a fade that temporarily reduced text contrast.
- Axe reported no WCAG 2.0/2.1 A/AA violations on the six main pages and the Phillips 66 case study in the final run.
- A separate Chromium smoke test served the production build under `/personal-portfolio/` and verified all 14 pages, browser asset loads, the three legacy destinations, project filtering, the sitemap, and the removed route.
- Screenshots are available under `artifacts/phase-2/`. The Cloud preview serves the root build. The live GitHub Pages site was not updated.
