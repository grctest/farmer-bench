# Stage 4 - Failure (storm blowout, auto repair order, repair_tile)

Verdict: **Partially functional** - the queued repair is unbound. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `repair_tile` (`infrastructure.ts:1044`) and the auto-created construct order.
| Reachable | pass | `repair_tile` requires a blown run; the queued order requires activation.
| Executed | pass | `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` rolls `blowoutProbabilityForField` on the `weather` stream, applies `applyTileBlowout`, emits `NOTICE-TILE-BLOWOUT-<field>-<year>-<day>`, and pushes a `construct` order with `effectData.kind='repair_tile'`.
| Effective | **partial** | The queued order is created by `createWorkOrder` with no `machineId`/`operatorId`, so it is an unbound construct order that needs activation; a direct `repair_tile` repairs the field and marks the matching order complete exactly once (D-08).
| Observable / recoverable | pass | Notice says repair queued; `get_drainage_status` names `repair_tile`.
| Settled / durable | pass | Blowout state persists; repair restores condition >= 0.9.
| Repeatable / economical | pass | `repairPending` prevents duplicate orders.

## Trace

- Engine: `stormTileBlowoutProbability`, `applyTileBlowout`, `tileBlowoutRepairCostCents`, `repairTileBlowout`, `createWorkOrder`, `allocateWorkOrderId`.
- Tool: `repair_tile`.
- Persisted state: `field.drainage.tileBlowout`, work orders.
- Ledger/NAV: repair cost (stage 5's D-01 issue).

## Notes

D-08 in findings-and-fixes.md.
