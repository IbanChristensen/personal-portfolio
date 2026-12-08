# Durable project safety rules (merge into existing AGENTS.md)

- Preserve user changes and project-specific instructions. Inspect actual stack before applying controls.
- Never commit credentials, private source documents, customer data, raw private assets or detailed security reports. Treat public Git history as public; exclude sensitive metadata and build artifacts. Do not print secrets.
- Review every new input surface for validation, safe rendering, authorization and abuse risks; enforce protected actions and business rules server-side where applicable.
- Review dependency changes, use lockfiles and least-privilege CI. Run build, relevant tests, security scans and public-output checks before requesting publication.
- Use synthetic data and bounded authorized local/staging tests; production and external accounts read-only unless separately approved.
- Require explicit owner approval for push/deploy, indexing/tracking, credential rotation, history rewrite, account/permission changes, paid services and major risky changes.
- For launch review, use website-launch-toolkit/MASTER.md (or the installed website-launch-review skill). Audit is read-only by default; HARDEN permits scoped local fixes only. Keep reports private and record evidence, limitations and actual test results.
