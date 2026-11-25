# Public-API surface hygiene — analysis-only audit (v2)

This folder contains a **read-only, source-verified** audit of FarmBench's curated public API surface. It is the second-pass (`code-quality-v2`) review: the earlier `code-quality/public-api-surface-hygiene/` findings were treated only as a cross-check, and every conclusion here was re-derived from fresh reads of the current source, barrels, manifest, generator, gate scripts, and `lat.md/` design docs.

**No repository file was changed.** Every "fix" in [`findings-and-fixes.md`](findings-and-fixes.md) is a text-only proposal with exact file/symbol-level before/after and evidence citations. Implementation is a separate, explicit follow-up request.

## Documents

| Document | Covers (prompt §3 step) |
|---|---|
| [`01-inventory-exports.md`](01-inventory-exports.md) | Step 1 — inventory of `index.ts`, `ops-surface.ts`, `public-engine.ts`, and `public/` barrels |
| [`01b-barrel-to-manifest-comparison.md`](01b-barrel-to-manifest-comparison.md) | Step 1 — static barrel-to-`api-manifest.json` comparison (the required comparison document) |
| [`02-check-grouping.md`](02-check-grouping.md) | Step 2 — engine/domain/ops grouping vs `lat.md/api-barrels.md` |
| [`03-discriminated-results.md`](03-discriminated-results.md) | Step 3 — discriminated tool envelopes and typed failure data |
| [`04-hide-internals.md`](04-hide-internals.md) | Step 4 — internal-module leak check and public reachability |
| [`05-regenerate-and-document.md`](05-regenerate-and-document.md) | Step 5 — manifest generation, doc/backlink state, proposed documentation changes |
| [`06-validation.md`](06-validation.md) | Step 6 — validation posture (command-based validation intentionally skipped) |
| [`findings-and-fixes.md`](findings-and-fixes.md) | Severity-ranked findings; in-scope findings separated from out-of-scope blockers |

## Method and constraints

- Read the four designated focus docs (`lat.md/public-api.md`, `lat.md/api-barrels.md`, `lat.md/scripts-and-tooling.md`, `lat.md/architecture.md`), plus `README.md`, `CONTRIBUTING.md`, and supporting docs (`lat.md/code-quality-improvements.md`, `lat.md/design-decisions.md`, `lat.md/remediation-state.md`). Did **not** read `plans/`, `deferred/`, `lat.md/tests/**`, or `lat.md/.cache/**`.
- Authoritative inputs: `src/farmbench/index.ts`, `src/farmbench/public-engine.ts`, `src/farmbench/ops-surface.ts`, all `src/farmbench/public/*.ts` barrels, `src/farmbench/api-manifest.json`, `scripts/generate-api-manifest.ts`, `scripts/check-api-barrels.ts`, `package.json`.
- Public surface derived **statically** by reading barrels and the committed manifest and comparing them (see [`01b`](01b-barrel-to-manifest-comparison.md)).
- Per operator instruction, **command-based validation was intentionally skipped** — no `bun`, tests, `api:check`, `api:barrels`, manifest generator, benchmark, or `lat check` was executed. Fast `lat_*` lookups and Read/Grep/Glob were used for evidence only.

## Headline result

The prior pass's Critical/High/Medium defects are **verified fixed** in the current tree: the seven livestock stress helpers and the two advisory helpers are reachable from both engine entry points, the manifest pins **1007** runtime exports, and a `api:barrels` consistency gate is wired into `check`. No barrel/manifest discrepancy was found by static comparison. Remaining items are Low/Info curation, documentation, and traceability gaps documented in [`findings-and-fixes.md`](findings-and-fixes.md).
