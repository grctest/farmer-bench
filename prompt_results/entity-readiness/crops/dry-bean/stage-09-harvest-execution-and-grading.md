# Stage 9 — Harvest execution and quality grading

**Stage question:** Does a dry-bean harvest bind a matched header and calibrated combine settings, price rotor loss, cracked grain, rock ingestion and header mismatch, persist integer pounds, a 60 lb/bu test weight, grade/dockage (splits, foreign matter), reconcile nutrient export and roll back rejected work?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | PASS | source-verified | `harvest_field`, `configure_machine`, `manage_harvest` |
| Reachable | PASS | source-verified | machine/header prerequisites reported |
| Executed | PASS (source) | source-verified | completion mints one lot and posts costs |
| Effective | PASS | source-verified | settings, header, rock, splits/FM, moisture drive value |
| Observable & recoverable | PASS | source-verified | mismatch/rock outcomes and enabling tools |
| Settled & durable | PASS | source-verified | lot and ledger persist |
| Repeatable & economical | PARTIAL | source-verified | no run |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| `checkMachineConfigure` | `engine/machinery.ts:832`; `tools/registry/machinery-configure.ts:225`; `registry-work-order-activation.ts:1482` | source-verified | PASS |
| Combine setting windows | `engine/machinery.ts:1615-1622` (`COMBINE_SETTING_WINDOWS`) | source-verified | PASS |
| Rotor loss / cracked dock | `engine/machinery.ts:1636` (`combineRotorLossPct`), `:1665` (`crackedGrainDockPct`); `machinery-system.ts:1510-1514` | source-verified | PASS |
| Combine loss consumed at harvest | `engine/crop-completion-harvest.ts:800-856` (`combineLossFromSettings`, `isCombine`) | source-verified | PASS |
| Header coverage / mismatch | `engine/scheduler/machine-capability.ts:94`, `:919`; `engine/harvest.ts:844` | source-verified | PASS |
| Rock ingestion outcome | `engine/crop-completion-harvest.ts:857-878` | source-verified | PASS |
| Integer pound lot quantity | `engine/harvest.ts:811-850` | source-verified | PASS |
| Splits/FM persisted on the lot | `engine/crop-completion-harvest.ts` harvest report; `crop-quality.ts:2297-2305` | source-verified | PASS |
| 60 lb/bu test weight band | `catalog/data/grain-handling.json`; `engine/crop-quality.ts` (`grainTestWeightBand`) | source-verified | PASS |
| Nutrient export reconciles | `engine/crop-completion-harvest.ts:609` | source-verified | PASS |

## Trace

`harvest_field` → harvest work-order creation (window, machine capability/header) → `activate_work_order` binds machine/operator → completion → `applyCropWorkOrderCompletion` → `combineLossFromSettings`, `rockIngestionOutcome`, `headerMismatchOutcome`, Sclerotinia grade, over-N overlay, shatter → `harvestToInventory` + `settleCropNutrientsAtHarvest` → lot/field history/ledger → observation → NAV → invariants.

## Source-verified specifics

- Combine loss physics only apply when `isCombine` is true for the bound machine (`crop-completion-harvest.ts:800-845`).
- Dockage is per bushel; for lb-denominated oilseeds it is converted back to the lot unit, but dry bean is not an oilseed, so its dockage uses the crop base price directly (`crop-completion-harvest.ts:839-856`).

## Gaps

- No dry-bean-specific defect was found in the harvest execution path itself. The downstream inability to dry/bin the resulting pound lot is recorded in stage 11 (DB-01/DB-02/DB-03).
