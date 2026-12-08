# Website launch and security workflow

Use this toolkit for any website or web application. Treat it as an execution checklist, not a request to merely explain what to do. Project-specific requirements and explicit owner approvals take precedence. Inspect the real stack; do not introduce features just to satisfy a checklist.

## Execution modes
- AUDIT (default): read-only source/configuration review and ordinary bounded local/staging verification; no tracked-file edits, production mutations, or external account changes.
- HARDEN: audit first, then implement confirmed, scoped, nonbreaking fixes in a local working branch or workspace. Preserve existing design, functionality and user work. Retest. No remote push/deployment without explicit approval.
- LAUNCH REVIEW: recheck the intended release and provide precise launch steps. Never infer approval to publish, enable indexing/tracking, or change account settings from this mode alone.

## Start here
1. Read existing AGENTS.md and project documentation. Record actual repository, commit, branch, dirty state, environment, deployment revision if accessible, stack, and authorized scope. Never discard existing changes.
2. Inventory routes, public/private assets, data flows, accounts, roles, admin functions, APIs, databases, storage, uploads, payments, rewards, AI tools, analytics and third parties. Identify absent features and infrastructure responsibilities. Use synthetic data only; keep production, customer data and external accounts read-only. No stress tests, destructive exploits, brute force or scanning outside authorized scope.
3. Read and execute every applicable module, in order: 01-SECURITY.md, 02-PRIVACY-LEGAL.md, 03-ACCESSIBILITY.md, 04-SEO-DISCOVERY.md, 05-ANALYTICS.md, 06-DEPLOYMENT.md, 07-ONGOING-PROTECTION.md. Modules are a checklist, not independent permissions. Use official current documentation and record versions of tools used. If tools are unavailable, do available checks and record the gap. Do not install untrusted packages or bypass sandbox permissions.
4. In HARDEN mode, make small justified local fixes, preserve behavior, and rerun applicable checks. Require explicit approval for credential rotation, history rewriting, external account changes, branch restrictions, paid services, new tracking, significant upgrades, pushing or publishing. Never print secrets, private data or detailed exploitable evidence in public files or logs.
5. Track progress in a private report so work can resume across sessions. Complete all accessible independent tasks before consolidating blockers. Do not claim work ran if it did not.

## Deliverable
Keep detailed findings outside public repos/builds. Start with separate readiness ratings for security, privacy/legal, accessibility, discoverability and deployment: Ready / Ready with follow-ups / Blocked / Insufficient evidence. For every check record Pass / Fail / Needs verification / Not applicable / Hosting-provider responsibility; include severity (if relevant), redacted evidence, exact location, impact, fix, verification and actual result. Distinguish confirmed findings from hypotheses; do not call disabled indexing a security vulnerability. Include inventory, reviewed commit/environment, tools and test results, local changes, unresolved blockers, exact manual dashboard steps, and prioritized next actions. Never guarantee security, legal compliance, accessibility conformance or ranking. A passing automated scan is not proof of safety. If interrupted, record remaining tasks and resume instructions; report only completed work.
