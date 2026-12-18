# Stage 7 — Blowout, blowout repair and waterway — tile drainage system

**Verdict: Fully functional.** Storm blowout is seeded on the `weather` RNG stream, derives slope/condition/outlet from persisted field state, cuts the effective coefficient, emits a `TILE_BLOWOUT` notice and queues a `repair_tile` work order. `repair_tile` charges 8% of install and restores the coefficient; grassed-waterway conveyance and sediment (cap 5,000 kg/ha) are live in agronomy. Every failure is observable and recoverable. Evidence class: **source-verified** (the random outcome itself was not re-probed).

## Complete trace

- **Public tool/action + exact schema:** `repair_tile` (`infrastructure.ts#infrastructureToolEntries`, order 60.02, domain `operations`, `M/A/E`, `fieldId`/`field_id`); `get_drainage_status` (order 60.01, `'*'`) publishes odds. No "cause blowout" tool — purely seeded.
- **Registration & availability predicate:** one `repair_tile` entry; rejection codes `NOT_FOUND`, `NO_BLOWOUT`, `INSUFFICIENT_CASH` with `enablingTool: borrow_operating_line`.
- **Handler:** `repair_tile` computes `tileBlowoutRepairCostCents` (8% of persisted installed per-acre cost × acres), posts one `structures`/`cash` ledger pair, calls `repairTileBlowout` (clears blowout + blocked, condition → ≥0.9), completes any bound `repair_tile` work order and recomputes cash from the ledger.
- **Engine mutation:** `agronomy-field-weather.ts#settleFieldWeatherAndSoil:160-249` — on a night with installed, intact, unblocked-by-pending-repair tile, computes `blowoutProbabilityForField({storm:true})`, rolls `uniform(seed,'weather',year*365+day,'tile-blowout:<fieldId>',0)`, applies `applyTileBlowout` (coefficient ×0.15 via `effectiveDrainageCoefficientMmPerDay`, condition ×0.6, waterway ×0.7) and pushes a `createWorkOrder` `{operation:'construct', effectData:{kind:'repair_tile', repairCostCents}}`.
- **Scheduler/Night caller:** agronomy system in `runTick`; repair work order completes through scheduler → `crop-interventions.ts#applyTileRepairCompletion` (posts the same 8% once and stamps inspection).
- **Persisted state & invariants:** `field.drainage.tileBlowout`, `tileCondition`, `waterwayCondition`, `outletBlocked`; work orders; ledger/cash. `tile-drainage.ts#assertFieldDrainage` and `invariants-extra.ts` bound all state.
- **Observation/alert:** `TILE_BLOWOUT` notice (once per field-year-day), `get_drainage_status.blowoutProbability` from `stormTileBlowoutProbability`, `enablingTool: repair_tile`; `waterwaySedimentLossForField` feeds `erosionLossKgHa` in `agronomy.ts:1516-1526`.
- **Ledger/NAV settlement:** one 8% debit per repair; no duplicate charge on second call (`NO_BLOWOUT` guard).
- **Exact source symbols:** `agronomy-field-weather.ts#blowoutProbabilityForField#settleFieldWeatherAndSoil`, `tile-drainage.ts#tileBlowoutProbability#stormTileBlowoutProbability#applyTileBlowout#repairTileBlowout#tileBlowoutRepairCostCents#waterwayConveyanceShare#waterwaySedimentLossKgHa#waterwaySedimentLossForField`, `soil.ts#slopePctForField#coverFractionForField`, `core/rng.ts#uniform`, `infrastructure.ts#repair_tile`, `crop-interventions.ts#applyTileRepairCompletion`, `calibrated-weather.ts#majorFloodTrafficabilityDays`.

## Evidence matrix

| Gate | Status | Source evidence | Evidence class |
|---|---|---|---|
| Exposed | Pass | One `repair_tile` entry; status read exposed; no placeholder | source-verified |
| Reachable | Pass | Cash guard actionable; work order binds via `createWorkOrder` | source-verified |
| Executed | Pass | `settleFieldWeatherAndSoil` rolls and applies blowout; repair handler mutates state | source-verified |
| Effective | Pass | Blowout multiplies effective coefficient by 0.15; repair restores ≥0.9; waterway sediment capped at 5,000 in `waterwaySedimentLossKgHa:634-636` | source-verified |
| Observable and recoverable | Pass | `TILE_BLOWOUT` notice, status odds, `repair_tile` enabling tool, inverse guard paths | source-verified |
| Settled and durable | Pass | Cost posted once at tool or work-order completion; cash recomputed from ledger; grid state persists | source-verified |
| Repeatable and economical | Pass | Next season's blowout history persists in `field.drainage`; repair cost scales with acres and installed design | source-verified |

## Findings at this stage

- None. The blowout probability is derived from `slopePctForField` and cover (via the managed-field settlement) rather than a hardcoded status slope — verified current source. Flood trafficability uses `majorFloodTrafficabilityDays` through `armCatalogEvent` — verified current source.

## Resolved since prior audit

- Both items above were resolved in current source; do not re-report as open. The random draw outcome itself remains **not runtime-probed**.
