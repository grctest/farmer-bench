# Stage 4 — Condition and mortality (feed-hazard auditor)

## Stage verdict

**Partially functional.** Reserve quality, condition drift and hazard mortality terms are applied in the tick, but the quality input remains a price proxy and the hazard/mortality effects are not surfaced as an observable pre-loss warning.

## Scope

Reserve quality, condition drift and daily mortality after hazard exposure; persistence across ticks and observability before irreversible head loss.

## Evidence chain

| Gate | Current source | Label |
|---|---|---|
| Registry entry + phase | Read-only observation tools in `foundation.ts`, `observability.ts`; no dedicated mortality tool | source-verified |
| Provider schema / aliases | `get_herd_status` exposes reserve/care state; no hazard-specific argument | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified |
| Handler | `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` calls `src/farmbench/engine/livestock-reserves.ts#reserveQualityReport` | source-verified |
| Engine mutation | `src/farmbench/engine/livestock-reserves.ts#conditionDrift`, `#dailyMortality`, `#allocateSequentialShares`; `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` computes `hazardHealthPenalty`/`hazardMortality` | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/livestock.ts#createLivestockSystem` nightly tick | source-verified |
| Persisted state / invariants | `feedReserveKg`, `feedReserveValueCents`, `healthPct`, condition score on `LivestockHerd`; invariants check non-negative head | source-verified |
| Observation | `get_herd_status` publishes care ages/neglect; no hazard-condition alert in `observe-alerts.ts` | source-verified |
| Ledger / NAV / scoring | Head loss moves NAV through `src/farmbench/engine/zone-observability.ts#livestockNavValueCents` into `environmentalQualityBreakdown` | source-verified |

## Positive path

`reserveQualityReport` derives a quality score from value per kg; `conditionDrift` moves condition as reserves cover need; `dailyMortality` settles integer head loss from the tick's rate (which now includes the hazard mortality term). With ample safe feed the quality factor is neutral and no drift or hazard mortality is applied.

## Negative / guard path

Reserve quality has no moisture/toxin input, so an assayed-safe lot and a suspect lot of equal price score identically until the night lot-state branch fires. `dailyMortality` floors fractional expected deaths per tick, so a low exposure may produce zero immediate head loss.

## Citations

`src/farmbench/engine/livestock-reserves.ts#reserveQualityReport`, `src/farmbench/engine/livestock-reserves.ts#conditionDrift`, `src/farmbench/engine/livestock-reserves.ts#dailyMortality`, `src/farmbench/engine/livestock-reserves.ts#allocateSequentialShares`, `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`, `src/farmbench/engine/livestock-tick-helpers.ts#pastureIntake`, `src/farmbench/engine/zone-observability.ts#livestockNavValueCents`, `src/farmbench/tools/registry/foundation.ts#foundationToolEntries`.

## Evidence labels

All claims source-verified. Runtime not re-probed.

## Stage findings

- FH-77-5 — Medium — `reserveQualityReport` is a value/price proxy with no assay input; persist a lot hazard flag override.
- FH-77-3 — High — no pre-loss hazard/condition alert names the screening or replacement action.
