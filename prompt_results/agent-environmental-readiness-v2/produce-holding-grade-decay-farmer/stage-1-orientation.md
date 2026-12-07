# Stage 1 - Orientation

Does the lot readout expose holding hours, clamp condition and projected grade before a sale decision?

**Verdict: Partially functional.**

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Partial | Holding conditions and storage-risk fields are exposed; projected grade is not on the consolidated read. |
| Reachable | Yes | `get_storage_status`, `get_observation` and `hold_produce` are registered reads/actions. |
| Executed | Read-only | No mutation in this stage. |
| Effective | Partial | The agent can see moisture, storage loss and chilling, but must call `hold_produce` to see a projected grade. |
| Observable/recoverable | Yes | `hold_produce` returns `projectedLossPct` and `projectedGrade`; conditions can be corrected. |
| Settled/durable | N/A | Read-only. |
| Repeatable/economical | Yes | Reads are cheap relative to decay. |

## Per-stage trace

- **Tool/schema:** `get_storage_status`; `get_observation` sales/storage slices; `hold_produce` (`lotId`, `temperatureC`, `relativeHumidityPct`).
- **Registration/availability:** storage tools are `M/A/E` (`src/farmbench/tools/registry/storage.ts:2504-2512`); observability reads are phase `'*'` (`lat.md/tool-catalog.md:15`).
- **Handler:** `grainStorageView` (`src/farmbench/engine/observe-views-slices.ts:94`); `preSaleStorageRiskView` via `get_storage_status` (`src/farmbench/tools/registry/observability.ts:340`); `hold_produce` (`src/farmbench/tools/registry/storage.ts:2507`).
- **Engine mutation:** none in this stage.
- **Scheduler/Night caller:** not applicable.
- **Persisted state/invariants:** `InventoryStorageQualityState` carries `handlingClass`, `storedYearIndex`/`storedDay`, `holdingTempC`, `holdingRhPct`, `storageLossPct`, `chillingPct`, `clampCondition` and related fields (`src/farmbench/engine/state/storage-state.ts:258-272`). Storage invariants validate bounded values.
- **Observation/alert:** stored-lot rows publish moisture, grade, storage loss, holding temperature/RH, ventilation, elapsed holding days, wet hours, mycotoxin risk and chilling where applicable (`src/farmbench/engine/observe.ts:1315-1337`; `src/farmbench/engine/observe-views-slices.ts:159-225`). There is no produce-specific projected-grade row.
- **Ledger/NAV:** none in this stage.
- **Source symbols:** `grainStorageView`; `hold_produce`; `produceHoldingProfileForCrop`.
- **Evidence class:** source-verified.

## What works

A produce lot in a structure is visible with its stored grade, loss share and recorded holding conditions. Calling `hold_produce` gives an immediate projected loss and projected grade before committing to a sale.

## What is broken or missing

The consolidated observation has no produce row that pairs holding hours with a projected grade, so an agent must remember to call the action tool to see the forward risk. Finding `ENV74-M1`. Holding hours are also day-granular: both `hold_produce` and the Night pass compute `(day difference) * 24`, ignoring the phase, so the displayed hours can be up to 18 hours off. Finding `ENV74-L1`.
