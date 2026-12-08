# Verification - 22 stone / bruise / rock ingestion

## Fixed evidence setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
No dispatcher probe or live model provider was run; runtime behaviour is **not re-probed**.

## What was verified

- `stoneBruiseDockagePct` exists (`soil-grading.ts:336`) and is called at
  `crop-completion-harvest.ts:696` and `soil-grading.ts:262`.
- `rockIngestionOutcome` exists (`harvest.ts:517`) and is called at
  `crop-completion-harvest.ts:857`.
- Repair cash postings (`:284-338`), condition/NAV loss (`:305-319`) and downtime
  (`harvest.ts:538-567`) are all on the live harvest path.
- Downtime blocks scheduling (`scheduler.ts:738`, `registry-work-order-zones.ts:290`).

## What could not be verified

- The realised seed-1 cash difference between a stony uncaught-rock year and a clean year.
- Whether the two repair postings are intentional (no design note found).

## Queries used

- `rg 'stoneBruise|bruise|dockage|rockIngestion|stoneLoad|rockRisk' src/farmbench`
- `rg 'rockIngestion|rock|stoneDamage|stoneQualityFactor|projectedStone' src/farmbench`
- `rg 'outOfService|readyTick' src/farmbench`

## Evidence-class summary

source-verified: all technical claims. committed-artifact: none. runtime-probed: none.
historical: none.

## Enhancement pass

Re-verified this pass against current source (no bun test, harness, dispatcher probe or lat
CLI):

- `stoneBruiseDockagePct` (`soil-grading.ts:335-339`) and its callers
  (`crop-completion-harvest.ts:692-697`, `soil-grading.ts:258-264`, `:555`) - reproduced.
- `rockIngestionOutcome` (`harvest.ts:517-528`) and the harvest call
  (`crop-completion-harvest.ts:857-864`) - reproduced.
- Both repair postings in `crop-completion-harvest.ts:267-320` and `:322-339` - reproduced;
  both key off the same `rockOutcome.damageCostCents`, so F22-1 stands.
- Downtime seam `harvest.ts:538-567`, applied at `crop-completion-harvest.ts:865-873`, stamped
  at `:1422-1423`, blocked at `scheduler.ts:738` and `registry-work-order-zones.ts:286-295`,
  cleared at `machinery-system.ts:1033-1059` - reproduced.
- `crop-completion.ts:1663-1671` / `:1760-1769` still only forward `rockTrapEngaged` -
  reproduced (F22-2).
- Lot creation `crop-completion-harvest.ts:1298-1322` still has no stone dock field - reproduced
  (F22-3).

What could not be re-verified: the realised seed-1 cash difference between a stony
uncaught-rock year and a clean year (no dispatcher probe authorized). Runtime remains **not
re-probed** (fixed setup would be seed 42, standard diversified farm, 365 days).

Queries used in this pass:

- `rg 'stoneBruise|bruise|dockage|rockIngestion|stoneLoad|rockRisk' src/farmbench`
- `rg 'rockIngestion|rock|stoneDamage|stoneQualityFactor|projectedStone' src/farmbench`
- `rg 'outOfService|readyTick' src/farmbench`
- `rg 'gradingFactor|quality\.quantityFactor|harvestQualityOverlay' src/farmbench/engine/crop-completion-harvest.ts`
- `rg 'export function isStoneSensitiveCrop|FRUIT_STONE_SENSITIVE_CROPS|OILSEED_STONE_SENSITIVE_CROPS' src/farmbench/engine/soil-grading.ts`
- `rg 'stone|bruise' lat.md`

Evidence-class summary for the pass: source-verified - all dispositions; committed-artifact -
none; runtime-probed - none; historical - none.
