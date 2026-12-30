# Failure modes and recovery

## Scope

Enumerate over-capacity milking, full tank, missing operator, grounded/broken
parlor, mastitis and withdrawal holds, failed cold start, rejected repair and
failed auction. Check each rejection code is specific and non-destructive, that
`buildObservation` discloses the next enabling tool, a retry rebinds cow,
labour and tank without double-posting milk or cash, and no failed milking
becomes saleable milk.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | All failure codes are produced by concrete handlers and published in `tool-codes.ts` (`PARLOR_OVER_CAPACITY`, `PARLOR_BUSY`, `TANK_FULL`, `MACHINE_OUT_OF_SERVICE`, `PREREQUISITE`, `COOLER_UNAVAILABLE`, `MILK_HOLD`, `WITHDRAWAL_BLOCKED`, `WITHDRAWAL_ACTIVE`, `COHORT_MIXED_WITHDRAWAL`, `SCC_DUMPED`, `SPECIALTY_REQUIRED`, `WORKER_UNAVAILABLE`, `REPAIR_ALREADY_PENDING`, `ALREADY_SETTLED`, `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `NEEDS_RELIST`, `LEAD_TIME_EXCEEDS_HORIZON`, `DUPLICATE_EQUIPMENT`). Evidence: source-verified. |
| Reachable | Pass | Each path is reachable through a provider-visible tool with observable state. Evidence: source-verified. |
| Executed | Pass | Rejections return the input `state` reference unchanged (e.g. `PARLOR_OVER_CAPACITY`, `PARLOR_BUSY`, `TANK_FULL`, `MACHINE_OUT_OF_SERVICE` return `{ state, code, data }` with the original state). Repairs/settlements use once-keys. Evidence: source-verified. |
| Effective | Pass | A blocked milk draw (SCC/WITHDRAWAL/TEMP) decrements the herd bucket with no ledger posting and no inventory lot; no failed milking becomes saleable milk. Evidence: source-verified. |
| Observable & recoverable | Pass | `buildObservation` publishes `parlourCrew` (milkings due/done/missed, tank temperature, SCC, mastitis, withdrawal ticks, qualified crew, parlor condition, repair/lay-up enabling tools), `MACHINE_GROUNDED` and `SERVICE_DUE` notices cite `repair_machine`/`schedule_maintenance`. `enablingTool` is present on rejections. Evidence: source-verified. |
| Settled & durable | Pass | Retries after a successful collect do not double-post: the milk bucket is decremented, so a second draw has no stock. A repair replay hits `ALREADY_SETTLED`/`REPAIR_ALREADY_PENDING`; a failed auction hits `NEEDS_RELIST` and pays the 7,500¢ fee once. Evidence: source-verified. |
| Repeatable | Pass (source) | Re-running the same reject path after the enabling action succeeds (e.g. tank sold → collect). Evidence: source-verified. |

## Recovery map

| Failure | Code | Enabling tool | Non-destructive? |
|---|---|---|---|
| Over stall capacity | `PARLOR_OVER_CAPACITY` | `manage_livestock action:collect` with ≤6 ids | yes |
| Persisted full session | `PARLOR_BUSY` | `end_day` | yes |
| Full tank | `TANK_FULL` | `sell_product {productId:'milk'}` | yes |
| Missing parlor | `PREREQUISITE` | `buy_machine` | yes |
| Grounded/broken/laid-up | `MACHINE_OUT_OF_SERVICE` | `repair_machine` | yes |
| Cooler unavailable | `COOLER_UNAVAILABLE` | `repair_machine` | yes |
| Mastitis/withdrawal hold | `MILK_HOLD` / `WITHDRAWAL_BLOCKED` | `manage_livestock action:standstill_status` / `get_herd_status` | yes |
| SCC dump | `SCC_DUMPED` | `manage_livestock action:treat_mastitis` | yes |
| Untrained operator | `SPECIALTY_REQUIRED` / `WORKER_UNAVAILABLE` | `manage_workforce` / `hire_worker` / `rest_worker` | yes |
| Repair replay | `REPAIR_ALREADY_PENDING` / `ALREADY_SETTLED` | wait for `readyTick` | yes |
| Failed auction | `NEEDS_RELIST` | relist (7,500¢) | yes |
| No shed cover | `NO_COVERED_STORAGE` / `SHED_FAILED` / `SHED_FULL` | build/repair shed | yes |

## Verdict

**Mostly functional** (source-verified). The failure surface is broad,
specific and non-destructive. The cold-start failure mode has no recovery
(the only material gap); the malformed `milking` work-order operation is an
extra hazard.

## Findings

- **MP-F02 (High)**: failed cold start has no recovery path.
- **MP-F03 (High)**: a `milking` work-order operation can be started/queued
  without a field settlement path.

