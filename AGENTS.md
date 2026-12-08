# Portfolio development guide

- Build for recruiters, employers, and potential collaborators. Tie professional, entrepreneurial, and creative claims to Iban’s supplied work and experiences.
- Use restrained editorial typography, warm paper, dark green, and clearly labeled media. Preserve the desktop-to-mobile hierarchy and keep native keyboard and touch controls.
- Use the static Vite build and keep the site backend-free. Render key content in HTML so the site stays readable if client JavaScript is unavailable.
- Treat `content/` as the source of copy. Preserve the original Markdown. Put new copy, metadata, evidence, and links in content files. Keep design and rendering logic in `src/` and `scripts/`.
- Use motion to orient the visitor. Keep progressive enhancements lightweight, respect reduced motion, and avoid transitions that delay reading or interfere with scrolling.
- Put optimized, approved media under `public/media/`; retain originals privately. Write meaningful alt text and supply captions for videos. Label illustrations so they cannot be mistaken for personal photographs, route evidence, or product screenshots.
- Before handing off a change, build with `npm run build`, run `npm test`, review relevant screenshots, and check direct routes. Record any coverage gaps in the test report.
- Review the publication checklist before public changes. Keep source résumés, contact information awaiting approval, client information, credentials, and raw media out of Git. Never publish publicly without user approval.
- Confirm repository and working tree before Git work. Use descriptive commits and preserve existing user changes. Keep BeReading and other repositories outside this work.
- Preserve the six-page navigation and case-study grouping. Add a legacy route when moving a published project. Validate both the root build and the GitHub Pages repository prefix. Keep the deployment workflow manual.
- Use `content/galleries.json` for sorted, captioned WebP image and video entries. Strip EXIF and XMP without re-encoding supplied WebP where possible. Keep doubtful event associations marked for review and preserve full image framing.
- Run `npm run test:security`, `npm test`, and `npm run check:release` after content, dependency, or rendering changes. Use a redacted secret scan and keep private reports and source materials outside Git.
- Preserve the static content URL policy and production CSP. Test the Pages prefix and verify that approved artifacts exclude private files. Keep publication and indexing separately authorized.
- Use `website-launch-toolkit/MASTER.md` for launch reviews. Read the numbered modules and select AUDIT or HARDEN according to the owner’s request. Baseline the actual stack and record evidence and limitations privately.
- Preserve user changes. Use only bounded synthetic inputs in authorized local or staging environments. Keep production and external accounts read-only unless separately approved.
- Review newly added inputs, URL or rendering paths, data flows, and dependencies. Enforce authorization and business rules server-side if protected features are ever added. Use the lockfile and least-privilege CI.
- Never publish credentials, private documents, raw assets, customer data, sensitive metadata, or detailed audit results. Require owner approval for pushes, deployments, indexing, tracking, credential rotation, history rewrites, external security setting changes, paid services, and major architectural changes.
