# Gate 7 — Recoverable at real cost

**Verdict: Partially functional (source-verified).**

Reachable paid recoveries: fungicide in the flowering window, failed-stand
replant (`plant_field replant:true`), `terminate_crop`, `dispose_refused_lot`,
and (conditionally) `manage_storage aerate` when a serviced bushel structure
exists. Unreachable/limited: `manage_storage dry_batch` — the only route that
can lower `moisturePct` and recondition the lot — refuses a `lb` lot
(`NON_GRAIN_LOT`, **F1**), and the splits/FM condition has no cleaner (**F2**).

## Trace tuple

| Link | Evidence |
|---|---|
| Public tool/action & schema | `spray_field`, `plant_field replant`, `terminate_crop`, `dispose_refused_lot`, `manage_storage` (`dry_batch`, `aerate`, `refuel_dryer`), `plant_field`. |
| Registration & availability predicate | `registry.ts#TOOL_REGISTRY`, phase-gated. |
| Handler | `registry/field-work.ts`, `registry/storage.ts#dryBatch`, `food-safety.ts#disposeRefusedLot`. |
| Engine mutation | `drying.ts#dryGrainLot` (clears `storageLossPct`, re-prices), `storage-logistics.ts#clampDryBeanHeatRecovery`, `crop-completion.ts` replant path; `ledger.ts#postLedgerEntry`. |
| Scheduler / Night caller | `tick.ts#runTick`. |
| Persisted state | `lot.moisturePct`, `lot.grade`, `lot.heatDamageShare`, `lot.storageQuality`, `lot.dryingFeePaidCents`, `lot.dryingBatchOnceKey`; `ledger` operating lines. |
| Observation / alert | `get_storage_status`, `dry_batch` response (`heatDamageShare`, `grade: 'heat_damaged'`, `enablingTool`). |
| Recovery action | `dry_batch` (blocked, F1), `aerate` (conditional), spray, replant, dispose. |
| Buyer / disposal gate | `settledLotPriceCents`, `dispose_refused_lot`. |
| Ledger / NAV | `dryerBatchOnceKey` + `dryerBatchFeeOnceKey` (once-keyed fee); `ledger.ts#postLedgerEntry`; `scoring.ts#computeNav`. |
| Source symbols | `storage.ts#dryBatch` (unit gate), `drying.ts#dryGrainLot`, `#cropHeatDamageShare`, `#dryingHeatDamageApplies`; `storage-logistics.ts#clampDryBeanHeatRecovery`, `#DRY_BEAN_RESIDUAL_HEAT_DOCK_SHARE`; `market-sale-paths.ts#cropQualityRefusal`. |
| Evidence class | source-verified |

## Recovery options and their cost

| Option | Reachable | Cost | Residual |
|---|---|---|---|
| `manage_storage set_drying_temp` | yes (capped at 35 for dry_bean) | none | sets the global dryer setpoint |
| `manage_storage dry_batch` | **no (F1)** — `NON_GRAIN_LOT` for a lb lot | fee + fuel + `dryingFeePaidCents` | cleared `storageLossPct`; heat residual floor via `clampDryBeanHeatRecovery` |
| `manage_storage aerate` | conditional — requires an in-service bu structure | fan cost (`AERATION_FAN_COST_CENTS_PER_HOUR`) | equilibrium cap, not a recondition |
| `spray_field` fungicide | yes, inside `CROP_SPRAY_WINDOWS.dry_bean` | product + labour (`pestEconomics`) | removes the untreated share only |
| `plant_field replant` | failed stand only | seed + labour | no population threshold (F5) |
| `terminate_crop` | yes | field loss | stand removed |
| `dispose_refused_lot` | yes | no cash | lot removed, liability unchanged |
| splits/FM cleaning | **none (F2)** | — | — |

## Bounded, once-only recovery

- `dryingHeatDamageApplies` refuses a repeat haircut unless the lot is genuinely
  wetter; `clampDryBeanHeatRecovery` floors the residual share at 0.1.
- `dryerBatchOnceKey` / `dryerBatchFeeOnceKey` make the drying fee/idempotent.
- `binBaitStoragePests`/`dispose_refused_lot` are once-keyed by call.

## Not reachable (confirmation)

- Because `dryBatch` returns `NON_GRAIN_LOT` for a `lb` lot, the `dry_batch`
  response never executes `cropHeatDamageShare` or the recovery clamp for a
  dry-bean lot (F1).
