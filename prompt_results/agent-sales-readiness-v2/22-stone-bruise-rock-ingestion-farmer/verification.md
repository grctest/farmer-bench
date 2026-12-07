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
