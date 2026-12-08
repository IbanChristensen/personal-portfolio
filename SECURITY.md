# Security

For a security concern, use the repository’s private vulnerability reporting feature when available. Otherwise contact the owner privately through a verified channel. Keep credentials, private files and reproducible attack details out of public issues.

The portfolio publishes static files to GitHub Pages. The Pages workflow requires manual publication from main. The build permits only intended content URLs and release asset types. Public builds use a meta Content Security Policy, which does not provide HTTP-only controls such as frame-ancestors.

Before publishing, review the staged content and media rights, then run the project checks. Keep originals, private audit reports, credentials, and unapproved contact or résumé material outside the public Git history. If the dependency or secret checks fail, review the result privately and resolve the cause before deploying. Document narrowly justified scanner exceptions without recording secret values. Revert an approved bad revision on main and run the manual Pages workflow to roll back.
