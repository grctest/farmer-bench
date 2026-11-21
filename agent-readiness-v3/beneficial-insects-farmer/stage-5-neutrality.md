# Stage 5 — Neutrality

Do runs without releases stay bit-identical (trailing-factor discipline)?

## Intended behavior

`lat.md/precision-agronomy.md#Beneficial insects` requires an optional trailing factor so runs without releases are bit-identical; `lat.md/design-decisions.md#Determinism first` and `lat.md/simulation#Determinism` require seed-addressed, replay-identical state. The pattern matches wildlife and soil amendments in `lat.md/crops.md`.

## What works now

- `beneficialFieldFactor` returns exactly `1` when `field.beneficials` is empty or no record is active (`src/farmbench/engine/beneficials.ts:150`); `beneficialSuppression` has the same default (`src/farmbench/engine/beneficials.ts:179`). `fieldPestQuality` defaults its `beneficialFactor` parameter to `1` (`src/farmbench/engine/agronomy.ts:259`) and applies `1 - (1 - quality) * 1 = quality` when called without one.
- No state seam is created by absence: `field.beneficials` is optional (`src/farmbench/engine/state/field-state.ts:161`), so an untouched field omits the key from canonical state rather than writing an empty array.
- **Seed-1 probe confirmed end-to-end identity**: two fresh runs with identical no-release tool sequences (`get_field_status`, `get_observation`, one day advance) serialized to identical state JSON (`NO_RELEASE_BIT_IDENTICAL true`). The direct factor check on the opening field returned `1`.
- Neutrality also holds for the full-season comparison: after the day-30 release window expired, day-100 and day-200 `pestQuality` values matched the no-release run exactly (`0.4614`, `0.35`).

## What is broken or missing now

- No neutrality defect found for the release path. Any future refactor that makes `BENEFICIAL_PROFILES` data catalog-backed, or that adds a per-guild factor bag, must preserve the `1` default (BIF-01's fix touches this contract and should be guarded by the existing metamorphic checks in `lat.md/validity#Exploits, metamorphic, and counterfactual`).
- Advisory-only reads do not mutate state: `scout_field` writes a bounded `scoutingHistory` entry (`src/farmbench/tools/registry/field-work.ts:615`) regardless of releases, which is symmetric across released and unreleased runs and therefore not a neutrality break.

## Exact fixes

1. None required now. When implementing BIF-01, add a regression that asserts `fieldPestQuality(...)` with no factor bag equals the current scalar result to the last bit, and extend the beneficial metamorphic relation under `src/farmbench/validity/metamorphic.ts` if a new relation id is needed.
2. Keep `beneficials` absent (not `[]`) in opening state; do not eagerly initialize the array in `buildOpeningState`.
