# Stage 4 — Failure

## Stage verdict: Partially functional

Storms roll real blowouts and queue repair work, and the direct `repair_tile` tool posts an engine-derived cost, but the auto-created repair order has no bound resources or dedicated activation path.

## Scope

Trace storm blowout probability, automatic repair-order creation, `repair_tile`, activation/recovery, engine-derived repair cost and duplicate-repair prevention.

## Evidence chain

| Gate | Finding | Evidence |
|---|---|---|
| Registry entry + phase | `get_drainage_status` operations `*` and `repair_tile` operations `M/A/E` (infrastructure.ts:561, 627-630) | source-verified |
| Provider schema/fallback/aliases | `repair_tile` fallback keys `fieldId`/`field_id`, `machine_id`, `operator`, `repairCostCents`; handler ignores caller repair cost | source-verified |
| Dispatcher validation | normal validation and night mutation lock (dispatcher.ts:1014-1035) | source-verified |
| Handler | `repair_tile` rejects missing drainage (`NOT_FOUND`) and no blowout (`NO_BLOWOUT`), checks cash, posts `structures`/`cash`, calls `repairTileBlowout`, sets cash from `accountBalanceCents` (infrastructure.ts:633-684) | source-verified |
| Engine mutation | `stormTileBlowoutProbability` multiplies base blowout rate by storm intensity (tile-drainage.ts:406-445); `applyTileBlowout` sets `tileBlowout`, degrades condition and returns the bill (tile-drainage.ts:458-474); `repairTileBlowout` clears blowout/outlet and restores condition (tile-drainage.ts:477-485) | source-verified |
| Scheduler/Night caller | `settleFieldWeatherAndSoil` rolls `uniform(seed,'weather',...)` and pushes a `createWorkOrder` with `effectData.kind:'repair_tile'` (agronomy-field-weather.ts:88-159); `applyFieldOperationCompletion` calls `applyTileRepairCompletion` (crop-operations.ts:1010-1011) | source-verified |
| Persisted state/invariants | work-order `effectData.kind` is coupled to operation in `assertStateInvariants`/foundation checks; notices deduplicated by id | source-verified |
| Observation | `get_drainage_status` sets `enablingTool:'repair_tile'`; `observe-alerts.ts:761` publishes a high-severity blowout alert naming `repair_tile` | source-verified |
| Ledger/NAV/scoring | direct repair posts real cash; work-order path settles through `applyTileRepairCompletion` using engine-derived `repairCostCents` | source-verified |

## Positive path

A storm roll below `stormTileBlowoutProbability` sets `tileBlowout`, emits `NOTICE-TILE-BLOWOUT`, queues a repair order, and the agent calls `repair_tile` to restore flow and pay the 8%-of-install bill.

## Negative/guard path

`repair_tile` on an un-blown field returns `NO_BLOWOUT`; insufficient cash returns `INSUFFICIENT_CASH`; pending repair orders suppress duplicate blowout rolls (agronomy-field-weather.ts:93-100).

## Findings

- **TD-02 (Medium):** the auto-created repair work order has no machine/operator binding and no work-order activation alias for `repair_tile` (no `repair_tile` reference in `registry-work-orders.ts`, `registry-work-order-activation.ts`, or `scheduler/index.ts`). Fix: bind a state-derived machine/owner in `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` when pushing the repair order, or add a `repair_tile` activation alias in `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder`.

Source label: source-verified throughout. No runtime probe was run.
