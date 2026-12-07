# Stage 9 – Harvest execution and quality grading

**Stage question:** Does a real sorghum harvest require a covering header, calibrated combine settings, apply combine loss/cracked-grain dock, persist grade and test weight, reconcile nutrient export, and roll back a rejected order?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass – configure/harvest actions exposed | source-verified |
| Reachable | Pass – header + combine + field conditions | source-verified |
| Executed | Pass – completion applies losses and mints lot | source-verified |
| Effective | Pass – settings, header, moisture change lot | source-verified |
| Observable & recoverable | Pass – rejection codes, rollback | source-verified |
| Settled & durable | Pass – lot and soil debit post once | source-verified |
| Repeatable & economical | Pass | source-verified |

## Evidence matrix

| Claim | Location | Class | Verdict |
|-------|----------|-------|---------|
| Header covers sorghum | `machinery.ts:967`; `equipment.json:828` | SV | yes |
| Header mismatch outcome | `harvest.ts:454`; called `harvest.ts:844` | SV | live |
| Combine loss from settings | `harvest.ts:355`; called `crop-completion-harvest.ts:833` | SV | live |
| Cracked-grain dock | `machinery.ts:1665`; `machinery-system.ts:1514` | SV | live |
| Rock ingestion | `harvest.ts:517`; `crop-completion-harvest.ts:857` | SV | live |
| `harvestToInventory` | `harvest.ts:811` | SV | mints lot |
| Nutrient export reconciled | `crop-completion-harvest.ts:609` (`settleCropNutrientsAtHarvest`) | SV | live |
| 110 bu/ac ceiling bounds lot | `biologicalYield` in `yield.ts` uses catalog ceiling | SV | bounded |
| Rollback on rejection | rejection path returns state unchanged | SV | non-destructive |

## Trace

`harvest` order → `checkMachineConfigure` (`machinery.ts:832`) + header scope → scheduled completion → `combineLossFromSettings` + `rockIngestionOutcome` → `harvestedYield(..., {fieldHistory, cropId})` (`crop-completion-harvest.ts:603`) → `harvestToInventory` mints integer bushels at 56 lb/bu → `settleCropNutrientsAtHarvest` debits soil → history written → ledger/observation.

## Source-verified specifics

- The 56 lb/bu test weight is used consistently for sorghum residue conversion (`crop-completion.ts:203`) and grade band (`crop-quality.ts:2734-2737`).
- A sorghum lot cannot drift to a corn-like 60 lb/bu grade (`crop-quality.ts:2734-2737`).

## Gaps

- Exact combine-setting loss arithmetic for sorghum was not numerically reproduced; the functions are shared machinery.
