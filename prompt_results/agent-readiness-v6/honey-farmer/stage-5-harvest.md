# Stage 5 — Harvest

**Question:** Does Evening `manage_bees action:harvest` mint the saleable `honey_extracted` lb lot after capacity/contract/withdrawal/labor/grade/storage checks, distinct from advisory extraction/grade/storage/forage/standing actions?

## Evidence matrix

| Claim | Source | Class | Status |
|---|---|---|---|
| Harvest handler is Evening-gated and mints a lot | `src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney` line 62; routed from `manageBees` at `registry-livestock-bees.ts:156` | source-verified | Pass |
| Capacity, bloom, grade and storage helpers are live | `src/farmbench/engine/apiary-quality.ts#harvestCapacity`, `#honeyGrade`, `#extractionLabour` | source-verified | Pass |
| Withdrawal hold checked before lot mint | `registry-apiary-harvest.ts:256` (`honeyLotHoldUntilTick`); `engine/food-safety.ts#honeyLotHoldUntilTick` line 384 | source-verified | Pass |
| Rented-out colonies excluded | `lat.md/tool-plumbing.md:31`: Evening harvest excludes colonies rented for pollination | source-verified | Pass |
| `extraction`/`extraction_plan` books labour and reduces colony honey but mints no lot | `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesExtraction` | source-verified | Pass |
| `grade`/`honey_grade` and `standing`/`buyer_standing` are state-derived reads | `registry-livestock-bees-actions.ts#manageBeesGrade`, `#manageBeesStanding` | source-verified | Pass |
| `storage`/`dry_storage`, `forage`/`forage_report` mutate/observe distinct seams | `registry-livestock-bees-storage.ts#manageBeesStorage`; forage actions | source-verified | Pass |

## Trace

- **Public tools/actions:** `manage_bees action:harvest` (Evening), `extraction`, `extraction_plan`, `grade`, `honey_grade`, `storage`, `dry_storage`, `forage`, `forage_report`, `standing`, `buyer_standing`, `clean_storage`.
- **Handler:** `harvestApiaryHoney` checks phase, capacity, contracts, withdrawal, labor, grade and storage before creating an integer-lb `honey_extracted` lot with a unique id.
- **Engine mutation:** inventory lot mint, colony honey decrement, storage occupancy, labor charge.
- **Night caller:** storage revaluation/withdrawal clock in apiary/finance Night passes.
- **Observation:** `get_inventory`, `get_food_safety_status`, lot hold until tick.
- **Ledger/NAV:** labor and storage charges post; honey lot valued in NAV and at sale.

## What works

The harvest seam is genuinely distinct from the advisory extraction planner: only `harvest` mints a saleable lot, and it enforces the full gate chain including withdrawal and rented-colony exclusion. Grade is state-derived, so a caller cannot upgrade a honey lot by label.

## What is broken or missing

`extraction`/`extraction_plan` accepts `quantityKg` and books labor while reducing colony honey, which an agent can easily mistake for harvest; no result field says `mintsLot: false`. `grade`/`honey_grade` and `standing`/`buyer_standing` aliases lack a dedicated status tool and may not echo ignored caller overrides. The Evening-only gate is not published in `manage_bees status`.

## Fix

Add `mintsLot: false` and `enablingTool: 'manage_bees action=harvest'` to extraction results, publish `gradeSource: 'state'` in grade results, and include `harvestPhase: 'evening'` in `get_apiary_quality`.

## Regression scenarios

- **Positive:** Evening harvest of a withdrawal-clear colony mints one integer-lb `honey_extracted` lot; morning harvest is refused with `PHASE_LOCKED`.
- **Negative:** `extraction` reduces colony honey but leaves inventory unchanged and reports `mintsLot: false`.
