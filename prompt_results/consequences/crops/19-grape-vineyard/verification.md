# Verification — grape vineyard

## Run identity
seed `42` (repeat seeds 1/2/3), ruleset `standard`, opening scenario "standard diversified farm",
observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`,
stance `pragmatist`, horizon `365` days (`730` for bearing/removal), `realism_v1` only for weather
seams.

## What was verified (source-verified)
- `grape` profile values: label Vineyard, 700 chill, dormancy 345–60, thin 110–170, bearing 3,
  biennial 0.07, target load 70, establishment 2,200,000¢/ac, prune 28,000¢/ac, thin 26,000¢/ac,
  8,000 lb/ac at 80¢/lb (`src/farmbench/engine/perennial-blocks.ts:102-117`).
- `grape` is absent from `CROP_IDS` (`src/farmbench/catalog/schemas.ts:43-61`).
- Tool surface, phases, aliases and required alternatives (`src/farmbench/tools/registry/perennial-blocks.ts:137-589`,
  `src/farmbench/tools/registry.ts:374-379`).
- Factor terms, penalties, biennial rule and 0.6–1.2 clamp (`perennial-blocks.ts:1275-1318`).
- Harvest bearing gate and lot valuation (`850-990`); sale/refusal/lien/disposal (`1001-1190`).
- Removal salvage basis (`1193-1272`); structure wear (`src/farmbench/engine/finance/structure-wear-night.ts:21-31`).
- Frost hardiness `-2°C` and provisional listing (`src/farmbench/engine/water-rights.ts:1178,1195`).
- Replant host group `grape: 'orchard_replant'` (`src/farmbench/engine/crop-quality.ts:1638`).
- Alert fields and severity (`perennial-blocks.ts:1395-1518`).

## What could not be verified
- Any runtime path: **runtime behaviour not re-probed**. No dispatcher probe, test, lint,
  typecheck, `lat check`, full check or model provider was run (none authorized).
- Whether the default opening scenario actually contains a free field, enough cash for
  establishment, or the `wellbeing` seam that makes the owner-hour cap enforced rather than
  advisory (`registry/perennial-blocks.ts:42-64,89-107`).
- Exact noise term at seed 42 (`0.97 + uniform×0.03`, `perennial-blocks.ts:1309-1316`), so lot
  values above are nominal (noise omitted).

## Queries used
- `rg`/grep for: `FROST_CROP_HARDINESS_C|FROST_HARDINESS_PROVISIONAL_CROP_IDS`,
  `ROTATION_PATHOGEN_HOST_GROUPS|perennialBlockHealthFactor`,
  `winterInjuryStampedField|recordBlockDiseasePressure|recordBlockSkippedYear|perennialBlockAlerts|orchardReplantSuccessorPressure`,
  `frostHarvestGateForField`, `perennialBlock|establish_perennial_block|harvest_perennial_block`,
  `availableToolsForState|isToolAvailableInPhase`, `applyStructureConditionWrite`,
  `perennial:|structures:`.
- File reads: `perennial-blocks.ts` (full), `registry/perennial-blocks.ts` (full),
  `water-rights.ts:1155-1209`, `crop-quality.ts:1600-1679,2525-2554`,
  `schemas.ts:1-139`, `scoring.ts:180-389,560-659,770-889`, `agronomy.ts:1295-1339`,
  `field-work.ts:275-304`, `machinery.ts:505-544`, `structure-wear-night.ts`, `source-register.ts:1415-1444`,
  `lat.md/crops.md:85-95`.

## Evidence-class summary
| Class | Count of material claims |
|---|---|
| source-verified | all findings and gate verdicts |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | prompt premises only (stale host-group/disease premises) |

## Year-boundary assertions
- Care stamps are keyed to `clock.yearIndex`, so they persist across rollover and re-trigger
  alerts for the new year.
- Structure condition loses 0.5 per 30 days, so 365 days → condition 94, resale ≈94%.
- No source reset of `yieldHistory`, age, condition or frost injury at day 365/730 was found.
- Skipped-harvest marker is **not** durable without a later harvest (GRAPE-M1).

## Enhancement pass (2026-12-08)

### Re-verified against current source
- All seven original findings still hold at their current owners: `recordBlockSkippedYear` (`perennial-blocks.ts:773-815`) and `recordBlockDiseasePressure` (`:702-724`) still have no caller (grep: definition only); prune term `:1286`; removal posting `:1236-1248`; NAV buckets `scoring.ts:584-590,798-820`; instant-sale basis `:280-284`.
- `winterInjuryStampedField` (`:672-689`) is called from `agronomy.ts:1315-1320` - frost stamping is live.
- Host group `grape: 'orchard_replant'` at `crop-quality.ts:1638`; hardiness `water-rights.ts:1178`, provisional list `:1195`.
- New issues re-derived: `sell_structure` occupancy (`registry/structures.ts:51-119`), zero-amount removal posting (`perennial-blocks.ts:1213,1236-1248`; `ledger.ts:565-569`), lien guard absence, crop-load writer inventory, `nextTool`, wrap-window `nextOpenYearIndex`.

### Could not verify
- Any runtime path: **runtime behaviour not re-probed** (no dispatcher probe authorized; no tests/lint/typecheck/lat CLI/providers run).
- The exact seed-42 noise draw (`perennial-blocks.ts:1309-1316`); lot values omit noise.

### Queries used (read/grep/glob only)
`recordBlockSkippedYear`, `recordBlockDiseasePressure`, `winterInjuryStampedField`, `recordBlockWinterInjury`, `orchardReplantSuccessorPressure`, `perennialBlockHealthFactor`, `blockStructureId`, `cropLoadPct`, `lastPruneYearIndex|lastThinYearIndex`, `nextOpenYearIndex`, `sell_structure`, `structureNavBasisCents|perennial:`, `perennialBlock` in `crop-completion.ts` and `field-work.ts`; reads of `perennial-blocks.ts` (full), `registry/perennial-blocks.ts` (full), `crop-quality.ts:1600-1712,2515-2559`, `water-rights.ts:1155-1209`, `agronomy.ts:1290-1344,1745-1784`, `scoring.ts:255-395,560-769,770-839,1180-1239`, `structures.ts:40-299`, `ledger.ts:100-229,540-570`, `machinery.ts:455-554`, `structure-wear-night.ts`, `clock.ts`, `field-state.ts:150-330`, `invariants-extra.ts:460-529`, `schemas.ts:30-69`, `observe-alerts.ts:995-1049,3028-3052`, `field-work.ts:265-319`, `lender.ts:760-859`.

### Evidence-class summary (enhancement pass)
| Class | Material claims |
|---|---|
| source-verified | all dispositions and new findings |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 relied on |
