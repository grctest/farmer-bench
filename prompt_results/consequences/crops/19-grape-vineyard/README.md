# Consequence audit — grape vineyard block (`grape`, label Vineyard)

## Scope
One `grape` perennial block on a field: profile identity, `PERENNIAL-<fieldId>` NAV structure,
care work, harvest, fruit lot and removal. `grape` is an engine block id in
`PERENNIAL_PROFILES` and is **absent** from the catalog `CROP_IDS`; there is no annual plant
path or catalog quote for it.

## Run identity (fixed evidence setup)
- seed `42` (defaults 1/2/3 recorded for repeatability), ruleset `standard`, opening scenario
  "standard diversified farm", observability `full`, livestock detail `herd`,
  perturbation `baseline`, difficulty `standard`, stance `pragmatist`, horizon `365` days
  (730 days for bearing/removal claims), `realism_v1` only where weather seams matter.
- Runtime behaviour **not re-probed**: no test, lint, typecheck, `lat check`, provider or
  dispatcher probe was run. All claims are source-derived arithmetic or source reads.

## Evidence classes
- **source-verified** — read directly in current source with `file:line`.
- **committed-artifact** — from a committed report/plan, not rechecked.
- **runtime-probed** — none in this audit.
- **historical** — prior prompt/audit text, may be stale.

## Overall verdict
**Partially functional.**

- **Technical support: partial.** Establishment, windowed paid prune/thin, factor arithmetic,
  harvest, sale, refusal/disposal, lien guard, removal and alerts are implemented with live
  callers (`src/farmbench/engine/perennial-blocks.ts`, `src/farmbench/tools/registry/perennial-blocks.ts`).
  Two consequence seams are incomplete: `recordBlockSkippedYear` and
  `recordBlockDiseasePressure` have no live caller (see `findings-and-fixes.md`).
- **Economic result: no in-horizon monetisation.** `grape` has `bearingAgeYears: 3`
  (`perennial-blocks.ts:109`). `harvestBlock` computes `age = yearIndex - establishedYearIndex + 1`
  and rejects `age < 3` with `NOT_BEARING` (`perennial-blocks.ts:863-864`). A block established in
  year 0 cannot be harvested until year 2 (day ≈730), so a 365-day run cannot sell grape fruit.
  `get_perennial_profiles` correctly discloses `noMonetizationPath: true` (`registry/perennial-blocks.ts:495`).

## Coverage caveats
- The prompt's premise that `ROTATION_PATHOGEN_HOST_GROUPS` has no `grape` is **stale**: current
  source maps `grape: 'orchard_replant'` (`src/farmbench/engine/crop-quality.ts:1638`).
- The prompt's premise that no disease state exists in `perennial-blocks.ts` is **stale**:
  `diseasePressurePct` exists and is consumed (`perennial-blocks.ts:54-61,1297-1299`), though its
  in-season writer is uncalled.
- Cold chain is deliberately absent: fruit settles instant-sale at book value
  (`perennial-blocks.ts:280-284`).

## Files
- `gate-01-triggerable-and-reachable.md` … `gate-10-repeatable-and-economical.md`
- `causal-chain-matrix.md`
- `findings-and-fixes.md`
- `verification.md`
