# Stage 7 — Profit — rotation-planner

## Stage verdict

Not verifiable.

## Scope

Compare diverse versus tight sequences under a fixed seed through work-order costs, crop quality/yield, graded lot settlement and dual-basis NAV; verify a second season, four-season history bounds, year-boundary persistence and terminal settlement.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | plant/harvest/sale tools M/A/E | Exposed | source-verified |
| Provider schema / fallback / aliases | crop/quantity aliases admitted | Admits keys | source-verified |
| Dispatcher validation | `invokeTool`, `settledLotPriceCents` engine-derived price | Enforced | source-verified |
| Handler | `createPlantingWorkOrder`, `applyCropWorkOrderCompletion`, `harvestToInventory` | Real handler | source-verified |
| Engine mutation | quality/yield/history/lot writes | Mutates | source-verified |
| Scheduler / Night caller | `runScheduler` `scheduler/index.ts:343` | Runs | source-verified |
| Persisted state / invariants | `assertFarmPlanState`, `assertTillageState`, `assertStateInvariants` | Guarded | source-verified |
| Observation | field/zone alerts | Observable | source-verified |
| Ledger / NAV / scoring | `postLedgerEntry`, `scoreFarmRun`; reference artifact | Settled | committed-artifact |

## Positive path

Tight rotations degrade applied daily quality and continuous-corn yield, which propagates into graded lots and engine-derived settlement through `settledLotPriceCents` (`market-sale-paths.ts:108`), so a diverse sequence can settle at a higher grade under the same seed.

## Negative / guard path

No fixed-seed diverse-versus-tight A/B was executed. `withPlantingHistoryQuality` is dead, so a harvested crop's history does not feed the next planting quality; one season is effectively cosmetic across a rotation. The reference is negative on seed 1.

## Exact citations

- `src/farmbench/engine/field-history.ts#withPlantingHistoryQuality` (`:465`)
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (`:108`)
- `src/farmbench/engine/scheduler/index.ts#runScheduler` (`:343`)
- `src/farmbench/engine/state/invariants-extra.ts#assertFarmPlanState` (`:1324`)
- `docs/reference/scripted-year-baseline.json`

## Evidence labels

committed-artifact; source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| R-02 | High | `withPlantingHistoryQuality` dead; harvest history never feeds next planting quality. |
| R-03 | High | No diverse-versus-tight counterfactual; seed 1 negative. |
