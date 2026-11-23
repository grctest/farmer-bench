# Public API surface hygiene — analysis index

Read-only audit of FarmBench's curated public API surface: the `src/farmbench/public/` barrels, the top-level `index.ts` / `public-engine.ts` / `ops-surface.ts` entry points, and the generated `api-manifest.json`. This folder contains documentation only; no source, test, config, or `lat.md/` file was changed. Every proposed curation lives in [findings-and-fixes.md](findings-and-fixes.md) as severity-ranked text with exact file/symbol detail.

## Scope and grounding

- **Spec:** `code-quality-prompts/19-public-api-surface-hygiene.md` (including its `ANALYSIS ONLY — READ-ONLY AUDIT` banner).
- **Design docs read:** all non-test `lat.md/*.md` files; focused on `public-api.md`, `api-barrels.md`, `scripts-and-tooling.md`, `architecture.md`, plus `README.md` and `CONTRIBUTING.md`. `plans/`, `deferred/`, `lat.md/tests/**`, and `lat.md/.cache/**` were not read.
- **Authoritative source read:** `index.ts`, `public-engine.ts`, `ops-surface.ts`, all 27 files under `src/farmbench/public/`, `api-manifest.json`, `scripts/generate-api-manifest.ts`, `scripts/check-orphan-modules.ts`, `scripts/unused-exports-baseline.json`, the `ToolEnvelope` cluster in `runner/dispatcher.ts`, and `version.ts`.
- **Fixed seed / provider rule:** no CLI driver with a live model provider was invoked. Manifest inspection and barrel comparison were performed read-only (a throwaway comparison script under `/tmp/opencode/`, outside the repository). The manifest generator was **not** run because it writes files.

## Documents (one per Section 3 step)

| Step | Document | What it verifies |
|---|---|---|
| 1 | [01-inventory-exports.md](01-inventory-exports.md) | Inventory of `index.ts`, `ops-surface.ts`, `public-engine.ts` and every `public/` barrel; full barrel-to-manifest comparison. |
| 2 | [02-check-grouping.md](02-check-grouping.md) | Engine facets, domain barrels, and operations facets vs `lat.md/api-barrels.md`; misplaced re-exports. |
| 3 | [03-discriminated-results.md](03-discriminated-results.md) | `ToolEnvelope` discriminated union, `ok` narrowing predicates, typed failure data, barrel reachability. |
| 4 | [04-hide-internals.md](04-hide-internals.md) | No internal-only module leaks from a public barrel; every public symbol stays reachable. |
| 5 | [05-regenerate-and-document.md](05-regenerate-and-document.md) | Proposed manifest regeneration, `lat.md/` link updates, and narrow-symbol linking for any surface change. |
| 6 | [06-validation.md](06-validation.md) | `api:check`, `unused-exports`, `orphans`, `check`, and `lat check` evidence. |

## Headline result

The manifest is internally consistent with `index.ts` (1000 runtime exports, fingerprint match) and `bun run api:check` passes. The audit found one genuine public-surface gap — seven live livestock stress symbols published through the engine-only surface and the livestock facet but missing from the package root and manifest — plus a reciprocal two-symbol gap, redundancy/labeling drift in the "generated" barrels, limited manifest coverage of type-only exports, and pre-existing `lat check` failures. Details and exact proposed fixes are in [findings-and-fixes.md](findings-and-fixes.md).
