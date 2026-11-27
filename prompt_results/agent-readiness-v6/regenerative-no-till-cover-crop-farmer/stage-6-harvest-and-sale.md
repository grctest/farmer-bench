# Stage 6 — Harvest and sale

Stage verdict: **Fully functional**. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

## Scope

`harvest_field`, storage/drying as applicable, and `sell_spot`: verify rotation/amendment/cover effects reach grade/yield/value, lot identity, delivery gates, and cash exactly once.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, `src/farmbench/tools/registry/markets.ts#marketsToolEntries`, `src/farmbench/tools/registry/storage.ts#storageToolEntries` | one registration each |
| Provider schema / fallback / aliases | `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS`, `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | `field_id/fieldId`, lot/quantity admitted |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | closed required alternatives |
| Handler | field-work/market invokes | harvest then sale redirect |
| Engine mutation | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `src/farmbench/engine/field-history.ts#rotationPenaltyForFieldZone`, `#rotationAcceptance`, `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor`, `src/farmbench/engine/crop-nutrients.ts#settleCropNutrientsAtHarvest` | graded inventory lot and nutrient export |
| Scheduler / Night caller | `src/farmbench/engine/scheduler/index.ts#runScheduler` | completion at work-order resolution |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | integer lots, unique ids |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | lot/value visible |
| Ledger / NAV / scoring | `src/farmbench/engine/markets.ts#sellSpotLot`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents`, `src/farmbench/engine/scoring.ts#scoreFarmRun` | cash once, grade-based price |

## Positive path

Harvest completion consumes rotation history (`field-history`/`refinedRotationQualityFactor`), amendment/cover factors, and settles crop nutrient export capped by the soil pool, producing a graded lot. `sell_spot` uses catalog price with grade adjustment and consumes the lot once.

## Negative / guard path

Wet/unavailable windows, missing delivery, or lien hold reject sale with specific codes; a crop product passed to `sell_product` returns a `redirect: ['sell_spot','settle_elevator']` rather than an opaque failure.

## Findings

No stage-specific finding.
