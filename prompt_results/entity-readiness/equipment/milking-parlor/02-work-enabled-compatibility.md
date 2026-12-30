# Work enabled and compatibility

## Scope

Verify the parlor work is reachable through a real, provider-visible path, that
the schema admits every handler argument/alias, that an operator of adequate
skill and the target herd are bound, that 6 stalls cap concurrent cows and that
an over-capacity request fails or queues with an actionable path rather than
milking unbound cows. Also check whether a housing cap is real or only a
catalog string.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `manage_livestock` (`src/farmbench/tools/livestock/livestock.ts`) is the single milking entry, domain `livestock`, phase `M/A/E`, `available: state.livestock.length > 0`. The schema is generated from `input-schema-fallbacks` (`times_per_day` typed integer 2–3, `animalIds`/`animal_ids`, `force`, `workerId` aliases), and `manage_livestock` is dispatched with no duplicate registration. `set_milking` is one action that persists `milkingsPerDay`. Evidence: source-verified. |
| Reachable | Pass (with caveat) | The parlor is found by `equipmentId === 'milking_parlor'` and `machineDelivered`; `hasRobot` can substitute a serviced robotic milker (`assetForRule(state, 'set_milking', herd.id)`). `PREREQUISITE` returns `enablingTool: 'buy_machine'` when absent, and `parking` on lease expiry returns `enablingTool: 'lease_machine'`. Evidence: source-verified. |
| Executed | Partial | The real path is synchronous `manage_livestock action=collect` in `registry-livestock.ts`, not a work order. `start_work_order` requires a field, and the scheduler has no `operation === 'milking'` branch even though `WORK_ORDER_OPERATIONS` contains `'milking'` and `SPECIALTY_FOR_OPERATION.milking = 'milker'`. Evidence: source-verified. |
| Effective | Pass | `checkMachineConfigure` is **not** the parlor binding gate (it handles implements/headers/loaders). The collect handler performs the binding: operator specialty `milker` with skill ≥0.5 (`WORKER_SPECIALTIES.milker.minSkill`), `workerAvailable`, `workerWithinDailyShiftCap`, `operatorQualifiedForOperation(state, id, 'milking')`; requested cows vs `stalls` (`PARLOR_OVER_CAPACITY`); same-day session via `parlorSessionCows` (`PARLOR_BUSY`); `outOfService`/`laidUp`/condition `< GROUNDED_CONDITION` → `MACHINE_OUT_OF_SERVICE`. Evidence: source-verified. |
| Observable & recoverable | Pass | Rejections carry counts and `enablingTool` (`manage_dairy`, `end_day`, `repair_machine`, `manage_workforce`); observation publishes `parlourCrew` with parlor condition/out-of-service/laid-up and `enablingTool`s. Evidence: source-verified. |
| Settled & durable | Pass | `milkingsPerDay` persists on `HerdState`; `parlorStalls` persists on the machine; `invariants-livestock.ts` enforces `milkingsPerDay ∈ {2,3}`. Evidence: source-verified. |
| Repeatable | Partial | Repeated rounds work (`parlorSessionCows` releases to 0 each round; `enh-parlor-sessions` scenario), but the daily cadence is not capped. Evidence: source-verified. |

## Trace

`manage_livestock action=collect` → dairy gate → `parlor` lookup → lease expiry
→ `stalls`/session cap → operator specialty/availability → `MACHINE_OUT_OF_SERVICE`
→ tank/cooler gate → `milkAndBlock` → `deriveMilkComponents` →
`postLedgerEntry` → `applyMachineWear` → `breakdownHazard`/`rollBreakdown` →
`state.machinery.machines` update + `state.livestock` update (buckets,
`milkingsToday`, `milkingParlorMachineId`, per-cow state) → one inventory lot.

## Verdict

**Partially functional** (source-verified). The gates that exist are real and
non-destructive; the work-order model and the cadence cap are incomplete.

## Findings

- **MP-F03 (High)**: `'milking'` is a dead work-order operation; the live path is
  collect. `start_work_order` cannot bind the parlor without a field and the
  scheduler has no milking settlement.
- **MP-F04 (Medium)**: milking cadence is persisted but not enforced as a cap.
- **MP-F08 (Medium)**: the parlor imposes no housing cap; the dairy cap of 40 is
  a species constant (`HERD_HOUSING_CAPS.dairy_cow`), not parlor-derived.
- **MP-F11 (Low)**: `checkMachineConfigure` does not bind parlor/operator/herd;
  the prompt's named symbol is the implement/header compatibility gate.

