# Verification — strawberry planting

## Run identity
seed `42` (repeat 1/2/3), ruleset `standard`, opening scenario "standard diversified farm",
observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`,
stance `pragmatist`, horizon `365` days (`730` for second-season claims), `realism_v1` only for
weather seams.

## Verified (source-verified)
- `strawberry` profile: label Strawberry planting, 400 chill, dormancy 340–60, thin 90–150,
  bearing 1, biennial 0.05, target 75, establishment 600,000¢/ac, prune 12,000¢/ac, thin
  18,000¢/ac, 14,000 lb/ac at 110¢/lb (`src/farmbench/engine/perennial-blocks.ts:155-170`).
- `strawberry` absent from `CROP_IDS` (`src/farmbench/catalog/schemas.ts:43-61`).
- Provisional disclosure and haircut source (`perennial-blocks.ts:178-203`;
  `src/farmbench/catalog/source-register.ts:1422-1437`).
- Tool surface, phases, aliases, required alternatives (`src/farmbench/tools/registry/perennial-blocks.ts:137-589`,
  `src/farmbench/tools/registry.ts:374-379`).
- Factor terms, penalties, biennial rule, clamp (`perennial-blocks.ts:1275-1318`).
- Bearing gate and same-day rejection (`863-870`); lot valuation and haircut (`891-963`).
- Sale/refusal/lien/disposal (`1001-1190`); removal salvage basis (`1193-1272`).
- Monthly structure wear (`src/farmbench/engine/finance/structure-wear-night.ts:21-31`).
- Frost hardiness `-1°C`, provisional list (`src/farmbench/engine/water-rights.ts:1181,1198`).
- Host group `strawberry: 'orchard_replant'` (`src/farmbench/engine/crop-quality.ts:1639`).
- Alert fields and severity (`perennial-blocks.ts:1395-1518`).

## Not verified
- Any runtime path: **runtime behaviour not re-probed**. No probe, test, lint, typecheck,
  `lat check`, full check or provider was run.
- Whether the opening scenario has a free field, sufficient cash, or the wellbeing seam that
  makes the owner-hour cap enforced rather than advisory
  (`src/farmbench/tools/registry/perennial-blocks.ts:42-64,89-107`).
- The exact seed-42 noise term (`perennial-blocks.ts:1309-1316`); lot values omit noise.
- Whether an agent can actually establish early enough in year 0 to prune, thin and harvest
  before day 365 without hitting the owner-hour cap; that is a runtime question.

## Queries used
`rg`/grep: `FROST_CROP_HARDINESS_C|FROST_HARDINESS_PROVISIONAL_CROP_IDS`,
`ROTATION_PATHOGEN_HOST_GROUPS|perennialBlockHealthFactor`,
`winterInjuryStampedField|recordBlockDiseasePressure|recordBlockSkippedYear|perennialBlockAlerts|orchardReplantSuccessorPressure`,
`frostHarvestGateForField`, `perennialBlock|establish_perennial_block|harvest_perennial_block`,
`availableToolsForState|isToolAvailableInPhase`, `applyStructureConditionWrite`,
`perennial:|structures:`, `perennial-fast-bearing-yield-price`. File reads as for the grape
audit with `lat.md/crops.md:85-95`.

## Evidence-class summary
| Class | Material claims |
|---|---|
| source-verified | all findings and gate verdicts |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | prompt premises only (stale host-group/disease premises) |

## Year-boundary assertions
- Year-keyed care stamps persist and re-alert in the next year.
- Structure condition `-0.5` per 30 days → condition 94, resale ≈94% after 365 days.
- Provisional lot tags persist on the inventory lot until sale/disposal.
- Age 2 factor base `1.583` is clamped to `1.2` by `perennial-blocks.ts:1317`.
- Skipped-harvest marker is **not** durable without a later harvest (STRAWBERRY-M1).

## Enhancement pass

Re-read: the prompt (`prompts/consequences/crops/22-strawberry-planting.md`), `lat.md/crops.md`
(Orchard and perennial husbandry), all ten gate documents, the causal-chain matrix and every
source symbol cited by the report.

Re-verified (source-verified):
- All eight original findings: `recordBlockSkippedYear` (`perennial-blocks.ts:773`) and
  `recordBlockDiseasePressure` (`:702`) still have no caller; factor/penalty lines
  (`1284-1317`), prune window (`443-445`), establishment/removal postings (`388-400`,
  `1213-1248`), structures NAV and haircuts (`scoring.ts:584-590`, `798-820`), instant-sale sale
  path (`1001-1124`), disposal (`1133-1190`) and the register tolerance (`source-register.ts:
  1422-1437`) are unchanged in substance.
- New: the once-per-year harvest guard is block-instance-local (`perennial-blocks.ts:873-886`)
  and removal refunds the structure resale (`:1213`), so a same-year remove/re-establish loop
  repeats a full first-year harvest (NEW-01, High). Shared with the orchard reports and confirmed
  here: `structureInUse` has no block occupancy check (`tools/registry/structures.ts:51-119`) so
  `sell_structure` can decapitalise a live block and `removeBlock` then posts zero salvage, which
  the ledger rejects with a `TypeError` (`engine/ledger.ts:565-569`) (NEW-02);
  `removeBlock` has no `lienSaleGuard` (`perennial-blocks.ts:1193-1272` vs `:1058-1061`)
  (NEW-03); `cropLoadPct` is written only at establishment and by `thinFruit`
  (`perennial-blocks.ts:375,517`), so thin is a paid no-op at the seeded target (NEW-04); and
  `nextOpenYearIndex: late > 0 ? yearIndex + 1 : yearIndex` (`:1436`) is one year late for the
  wrap 340-60 prune window (NEW-05).

Could not re-verify:
- Any runtime behaviour: **runtime not re-probed** under the fixed identity (seed 42,
  standard, "standard diversified farm", 365 days). The RNG noise term (`1309-1316`) and the
  dispatcher success of the exploit chain are arithmetic-only claims here.

Queries used: grep `recordBlockSkippedYear`, `recordBlockDiseasePressure`,
`winterInjuryStampedField`, `perennialStandValueCents`, `consumeInventoryQuantity`,
`cropLoadPct`; reads of `src/farmbench/engine/perennial-blocks.ts` (whole file),
`src/farmbench/tools/registry/perennial-blocks.ts` (whole file), `scoring.ts` (560-640,
780-840), `crop-quality.ts` (2520-2550), `source-register.ts` (1410-1450),
`storage-logistics.ts` (860-905), `tools/registry/structures.ts` (40-129), `ledger.ts`
(540-571).

Evidence-class summary: source-verified 13 findings (8 original + 5 new); committed-artifact
(catalog/register rows); runtime-probed 0; historical only the stale prompt premises already
noted in the README.
