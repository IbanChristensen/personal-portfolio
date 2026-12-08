# Website Launch Toolkit

Reusable Markdown instructions for Codex and other coding agents. No scripts run automatically and no accounts or packages are included. Works with static portfolios, business sites and authenticated web apps. The agent must inspect the project and obtain appropriate permissions.

## Easiest setup
Unzip this folder into a project workspace (outside public/ or other deployed directories), or upload it to Codex and ask it to extract it into the workspace. Do not overwrite existing AGENTS.md. The generic instructions may be tracked if desired, but private reports and evidence must not be committed. Keep a master copy outside individual projects.

One prompt:
`Read website-launch-toolkit/MASTER.md and every module it references. Run in HARDEN mode against this project. Complete all applicable work and tests independently, report blockers and manual actions in one private report. Do not push or deploy without my approval.`

Read-only alternative: `Run website-launch-toolkit/MASTER.md in AUDIT mode.`

Targeted task: `Follow MASTER.md approval boundaries and run modules 04-SEO-DISCOVERY.md and 05-ANALYTICS.md in AUDIT mode.`

Final release: `Run the toolkit in LAUNCH REVIEW mode for the intended release; give exact remaining steps and do not publish.`

## Optional reusable Codex skill
If your Codex environment supports installing skills, use the built-in skill creator or installation workflow to register this folder as website-launch-review. Keep SKILL.md, MASTER.md and all numbered modules together. Ask Codex to confirm the skill is available in a new session before relying on it. Installation scope and paths depend on the Codex environment; uploading a ZIP alone does not install a global skill. Once installed, request: `Use the website-launch-review skill in HARDEN mode on this project.`

## Permanent rules
Ask Codex to merge AGENTS-TEMPLATE.md into the project's existing AGENTS.md and adapt the toolkit path or skill name. Do not replace existing project conventions. This provides durable safety instructions without running a full audit on every small edit.

## Limits
This is an instruction toolkit, not a security scanner or a guarantee. Codex may need tool permissions, package installation, authorized staging access or owner dashboard access. It consumes normal agent usage; long tasks can need another session. If interrupted, ask it to resume from its private report/checklist and complete remaining modules. No background completion is promised. Keep all private findings outside public repos/builds.
