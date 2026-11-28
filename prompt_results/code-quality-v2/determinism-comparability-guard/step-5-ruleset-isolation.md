# Step 5 — Ruleset isolation

Standard/realism gating is implemented in source, but the committed reference-year artifact now drifts, so the isolation claim is not machine-verified end to end.

## Evidence

- **source-verified:** `src/farmbench/engine/run-config.ts:62` `STANDARD_SPATIAL` (`cellM: 10`, zones/grid off), `:76` `REALISM_SPATIAL` (`cellM: 1`, both on), `:98` `parseRulesetId` (only `standard`/`realism_v1`), `:322` `isCanonicalStandardConfig` refuses to stamp a canonical standard config onto hashed state.
- **source-verified:** `src/farmbench/core/canonical.ts` omits absent extended keys, so merely shipping realism code cannot change a standard hash; `lat.md/design-decisions.md:43-49` records this.
- **runtime-probed:** `bun run reference:check` EXIT=1:
  ```
  Reference year drift detected:
    - finalHash drift for seed 2
    - terminalNavCents drift for seed 2: 8632619 != 8626432
    - profitCents drift for seed 2: -26548381 != -26554568
    - README.md profit figures drift from the committed artifact
    - lat.md/validity-evidence.md profit figures drift from the committed artifact
  ```
- **source-verified:** `lat.md/code-quality-improvements.md:50` records deterministic-by-default CLI seeding as not applied; `src/farmbench/settings.ts:80` returns `randomUUID()` unless `seedMode === 'fixed'`.

## Proposed work

Reconcile the seed-2 reference artifact (D3) and make CLI seeding deterministic by default only with explicit operator sign-off (D2). Do not update a golden/reference fixture merely to hide a physics difference.
