# 12. Failure modes and recovery

## Scope

Force each guard: 42-day lead not cleared, wrong crop scope, no co-op contract, full clamp, clamp beyond 30 days or without frost protection, mud, frost, unqualified operator, dry tank, grounded machine, overdue service, cold start, rejected quote or sale. Verify each rejection is specific and non-destructive with a disclosed next enabling tool; no path mints cash, duplicates the asset, half-applies a lift or strands a queued order. `assertStateInvariants` must hold across every failure and retry.

## Failure matrix

| Guard | Trigger | Code / location | Non-destructive? | Next tool disclosed | Result |
|---|---|---|---|---|---|
| 42-day lead not cleared | Apply harvest order before `availableDay` | `MACHINE_NOT_DELIVERED` (`machineCapabilityVerdict`) | yes | `end_day` | Pass |
| 42-day lead misses the harvest window (year 0) | Buy on day ≥ 219 | `OUTSIDE_LIFTING_WINDOW` (`liftingWindowRefusal`) | yes | `end_day` | Pass (year 0) |
| 42-day lead misses the window at year ≥ 1 | Any acquisition in season 2 | `OUTSIDE_LIFTING_WINDOW` regardless of date | yes | `end_day` | **Fail (BEET-03)** — guard is over-eager, never lets a season-2 purchase through |
| Wrong crop scope | Harvest potato/corn with the beet lifter | `CROP_SCOPE_MISMATCH` (`machineCapabilityVerdict`) | yes | `configure_machine` | Pass |
| Bare tractor on root crop | Harvest order with no scoped attachment | `IMPLEMENT_INCOMPATIBLE` | yes | `buy_machine` / `configure_machine` | Pass |
| No co-op contract | Sell/deliver an unsigned sugar-beet lot | no code — settles at 0.8× spot | n/a (succeeds at a discount) | none | **Fail (BEET-01)** — the intended hard gate is absent |
| Full clamp | Lift into a full clamp | `BIN_FULL` — only for bu lots; sugar beet (t) bypasses | n/a for beet | `build_root_storage` (only on `store_root_crop`) | **Fail (BEET-02)** |
| Store a lot without clamp capacity | `store_root_crop` on a full structure | `CAPACITY_EXCEEDED` | yes | `build_root_storage` | Pass |
| Clamp hold beyond 30 d / below 10 d | `store_root_crop` with `clampHoldDays` 9 or 31 | `INVALID_CLAMP_HOLD_DAYS` | yes | valid band in refusal | Pass |
| Clamp beyond the holding window | Night/observation after `windowDays` | `CLAMP_HOLD_EXCEEDED`, `rootHoldingAlerts` | yes (alert) | names `deliver_to_coop` — dead end for a `t` lot (BEET-07) | **Fail for sugar beet** |
| Clamp without frost protection in a freeze | Freezing Night on an unprotected clamp | `ROOT_FROST_EXPOSURE` notice + bounded shrink | yes (bounded loss) | `configure_root_store` | Pass |
| Mud / trafficability gate | Wet field pass | trafficability block + slip; forced pass `trafficOverride` | yes | `advance_one_day` / `trafficOverride` | Pass |
| Frost at lifting | Frost forecast ≤ 0 °C | `FROST_RISK` refusal unless `frostOverride` | yes | `end_day` / override | Pass |
| Unqualified operator (T3) | Bind an uncertified operator | `TIER_NOT_QUALIFIED` | yes | `manage_workforce` certify `equipment_training` | Pass |
| Dry tank | `fuelTankL <= 5` | `FUEL_EMPTY` | yes | `refuel` | Pass |
| Grounded machine | condition < 40 | `MACHINE_OUT_OF_SERVICE` (`grounded_until_serviced`) | yes | `repair_machine` | Pass |
| Overdue service | 100 h or 500 km | `DUE_SERVICE` | yes | `schedule_maintenance` | Pass |
| Cold start (summer diesel in freeze) | Winter Night with summer diesel | `COLD_START_REFUSED` | yes | `refuel` (winter diesel) | Pass |
| Rejected repair quote | `conditionGain` on a 100-condition machine, bad vendor/worker | `VALIDATION_ERROR` / `IMPLEMENT_INCOMPATIBLE` | yes | no cash posted | Pass |
| Rejected sale (leased / bound / lien) | `sell_machine` on a leased or bound machine | specific codes, no ledger write | yes | enabling tool in data | Pass |
| Duplicate asset | Buy the same equipment twice | `DUPLICATE_EQUIPMENT` | yes | `sell_machine` | Pass |
| Cash mint / double post | Replay of a `buy_machine` / `repair_machine` call | once-keys (`equipment_order:*`, `repairLedgerOnceKey`) | yes | — | Pass |
| Half-applied lift | `BIN_FULL` / `FROST_RISK` refusal | state unchanged, order requeued with `pausedReason` | yes | as above | Pass |
| Stranded queued order | Order paused with no path | every pause carries an `enablingTool`; scheduler auto-resume | yes | yes | Pass |
| Invariants hold across failures | `assertStateInvariants` on post-invoke state | `engine/state/invariants.ts` 256 via dispatcher 1660 | — | — | Pass |

## End-to-end trace

- **Public tool/action**: the refusal is returned from the same tool that was called; every refusal is a normal `StepResult` with `code` + `data.enablingTool`.
- **Schema**: validation happens before any mutation; `validateToolArgs` (`runner/tool-validation.ts` 252) rejects unknown/mistyped arguments.
- **Handler**: handlers return the incoming `state` unchanged on refusal.
- **Engine mutation**: none on refusal; `assertStateInvariants` still runs on the post-invoke state.
- **Scheduler/Night**: `machineCapabilityVerdict` on each tick re-checks and pauses; the scheduler resumes when the enabling condition changes.
- **Persisted state**: `state.workOrders[].status/pausedReason`, notices, once-keys.
- **Observation/alert**: refusal `data.enablingTool`; the enabled-tool whitelist is validated against the provider-visible name set (`tools/registry.ts`).
- **Ledger/NAV**: no posting on a refused path; accepted paths post once.
- **Exact source symbols**: `machineCapabilityVerdict`, `liftingWindowRefusal`, `latePlantingWindowVerdict`, `contractSaleRefusal`, `assertStateInvariants`, `invokeTool`.

## Verdict

**Partially functional.** Most guard paths are specific, non-destructive and disclose the next enabling tool, and the invariants hold across refusals and replays. Four guards are unsound: the co-op contract gate does not exist for sugar beet (BEET-01), a full clamp does not block lifting (BEET-02), the clamp-hold recovery alert names a tool that refuses sugar-beet lots (BEET-07), and the year ≥ 1 lifting window mis-fires (BEET-03). The planting-window guard also blocks valid acquisition dates (BEET-04).
