# Stage 11: Failure modes and recovery

**Stage verdict: Partially functional** — **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PARTIAL | Specific codes exist (`NO_DRYER_FUEL`, `DRYER_BROKEN`, `ALREADY_DRY`, `UNSAFE_STORAGE`, `INSUFFICIENT_FUNDS`); no overheat/calibration/full-bin-specific dryer code. |
| Reachable | PARTIAL | Fuel/cash/ALREADY_DRY paths reachable; broken/overheat/out-of-band paths require an injected/unreachable dryer state. |
| Executed | PARTIAL | Each rejection returns the original `state` unchanged (non-destructive). |
| Effective | PARTIAL | Refuel + recalibrate paths incomplete (GD-REFUEL-SCHEMA, GD-CALIBRATION); repair path dead (GD-RECOVERY). |
| Observable and recoverable | FAIL | Recovery enabling tools are wrong or undeclared for three of six failure modes. |
| Settled and durable | PASS | Once keys prevent double fuel/fee posting; `assertStateInvariants` runs post-invoke and at tick close. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run; guard paths not exercised at runtime. |

## Failure-mode trace

| Failure | Rejection code (source) | Non-destructive? | Recovery | Status |
|---|---|---|---|---|
| Fuel runs out | `NO_DRYER_FUEL` (`storage.ts#1361-1376`, #1495-1510; `automation-effects.ts#885-895` `AUTOMATION_NO_DRYER_FUEL`) | Yes — returns original `state` | `refuel_dryer` via `refuelDryer` (#635-708), posts one fuel line | **Broken:** provider schema lacks `amountCents` (GD-REFUEL-SCHEMA) and no dryer exists (GD-06) |
| Overheat >60 °C | No refusal; heat damage is applied (`storage.ts#1265-1271`, #1344-1359), grade `heat_damaged`, value haircut | Mutates lot intentionally | "Cool": lower `state.dryer.airTemperatureC` | **Partial:** damage applied on public path; crop-specific ceiling skipped on Night/direct path (GD-HEAT-CROP) |
| Out-of-band calibration | None — `assertDryerAssetState` only coarse-bounds rate/condition | N/A | No calibration action | **Broken** (GD-CALIBRATION) |
| Full destination bin | `UNSAFE_STORAGE` (`storage.ts#1292-1307`) with `redirect: ['store_grain']` | Yes | Move/store grain via `store_grain`/`move` | **Works** |
| Broken burner / dryer | `DRYER_BROKEN` (`storage.ts#1209-1220`) / `AUTOMATION_DRYER_UNSERVICED` (#803-812) | Yes | Named `repair_infrastructure_asset` / `manage_storage` — neither can repair a dryer | **Broken** (GD-RECOVERY) |
| Double claim on one batch | `replayed: true` (`storage.ts#1400-1406`; Night `hasLedgerOnceKey` #936-938), once keys `dryerBatchOnceKey`/`dryerBatchFeeOnceKey` | Yes — unchanged state | Idempotent by design | **Works** |

## Complete trace

- **Invariants.** `assertStateInvariants` (`invariants.ts#127-236`) calls `assertDryingBatchState` (drying.ts#347-369) and `assertDryerAssetState` (invariants-extra.ts#1230-1259). It conserves bushels/moisture bounds through the lot/batch writers and rejects duplicate batch ids, missing-lot live batches and impossible status. Dispatcher runs it post-invoke (`dispatcher.ts#1620`); `runTick` runs it at tick close (`tick.ts#117`).
- **Non-destructive rejections.** `dryBatch` short-circuits before any inventory/ledger mutation on reserved lot, non-grain, missing profile, broken dryer, already dry, unsafe destination, fuel shortfall and insufficient funds (#1157-1391). Each returns the same `state` reference.
- **Wet clock consistency.** `advanceWetHoldingClocks` runs each phase window in `market-system.ts#528` with elapsed hours; a rejected batch leaves the clock untouched and Night continues to age the wet lot, emitting `WET_HOLDING_LIMIT` at the limit (#532-546).
- **Evidence class:** source-verified.

## Entity-specific checks

- Six distinct failures with specific codes? **Four have codes; overheat is a damage outcome, out-of-band calibration has none.**
- Recovery paths: refuel (broken schema), cool (works), recalibrate (absent), move grain (works), repair (dead), double-claim (idempotent).
- `assertStateInvariants` prevents double fuel/grade posting? **Yes** via once keys + batch-state validator.
- Clock consistent across the tick? **Yes.**

## Findings

- **GD-RECOVERY — High** — broken dryer cannot be repaired.
- **GD-REFUEL-SCHEMA — Medium** — refuel recovery not invocable from the advertised schema.
- **GD-CALIBRATION — Low** — no out-of-band code/calibration action.
- **GD-HEAT-CROP — Medium** — crop-specific overheat handling incomplete.

Back to the [pack index](../README.md).
