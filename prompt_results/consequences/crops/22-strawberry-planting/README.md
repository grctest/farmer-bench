# Consequence audit — strawberry planting block (`strawberry`, label Strawberry planting)

## Scope
One `strawberry` perennial block: profile identity, `PERENNIAL-<fieldId>` NAV structure, care
work, first-year harvest, provisional fruit lot and removal. `strawberry` is an engine block id
in `PERENNIAL_PROFILES` and is **absent** from catalog `CROP_IDS`. This is the only profile that
bears in one year; its yield/price are tagged `FAST_BEARING_PERENNIAL_PROVISIONAL`.

## Run identity (fixed evidence setup)
seed `42` (repeat 1/2/3), ruleset `standard`, opening scenario "standard diversified farm",
observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`,
stance `pragmatist`, horizon `365` days (`730` for second-season claims), `realism_v1` only for
weather seams. Runtime behaviour **not re-probed**: no test, lint, typecheck, `lat check`,
provider or dispatcher probe was run.

## Evidence classes
source-verified (`file:line`) · committed-artifact (none) · runtime-probed (none) · historical
(prompt premises, may be stale).

## Overall verdict
**Partially functional.**

- **Technical support: partial.** The one-year bearing path, provisional haircut, sale,
  refusal/disposal, lien guard, removal and alerts have live callers. Two consequence seams are
  incomplete: `recordBlockSkippedYear` and `recordBlockDiseasePressure` have no live caller
  (`findings-and-fixes.md`). A third semantic wrinkle: the register `tolerancePct` is used
  directly as a haircut percentage.
- **Economic result: marginally positive in horizon (first year).** First harvest is possible in
  year 0 after the establishment day (age 1 ≥ bearing age 1; same-day rejected at
  `perennial-blocks.ts:865-870`). At age 1, open_center, pruned: factor `≈0.917`, quantity
  `≈12,838 lb`, US No.1, unhaircut `≈1,412,180¢`, 50% haircut → lot value `≈706,090¢`. Outlay
  `600,000 + 12,000 + 18,000 = 630,000¢`, so a first-year sale is marginally positive but the
  provisional haircut and unverified yield band dominate the margin.

## Coverage caveats
- Prompt premise "`ROTATION_PATHOGEN_HOST_GROUPS` has no `strawberry`" is **stale**:
  `strawberry: 'orchard_replant'` (`src/farmbench/engine/crop-quality.ts:1639`).
- Prompt premise "no disease/stand-loss state exists in `perennial-blocks.ts`" is **stale** for
  disease (persisted `diseasePressurePct`, `perennial-blocks.ts:54-61,1297-1299`); there is still
  no stand-loss state.
- Cold chain is deliberately absent: fruit settles instant-sale at book value
  (`perennial-blocks.ts:280-284`).

## Files
`gate-01` … `gate-10`, `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.
