# Stage 6 — Wear, service and breakdown

Scope: per-bale wear, cold-season factor, service interval/cost, breakdown hazard, work-rate factor. Seed/ruleset/horizon: fixed seed not executed; `standard`; 365 days. Runtime **not re-probed**.

## Verdict

- Overall stage verdict: **Partially functional** (source-verified).
- Technical support: wear, service and breakdown math are live in the Night machinery pass; work-rate factor changes progress time rather than bale yield, and a blocked/completed tick uses a different wear path.
- Economic result: service cost 2% of value + 12,000¢ is charged at Night; profitability not verifiable.

## Evidence matrix

| Claim | Evidence class | Source / artifact | Result |
|---|---|---|---|
| `applyMachineWear` adds `min(5, hours × wearFactor × 0.1 × weatherWearMultiplier)` | source-verified | `machinery.ts:174-198` (`baseWear` `:181`, cap `:182`, recomputed resale `:187`) | pass |
| Cold-season wearFactor 2 vs 0.5 mild | source-verified | `COLD_WEAR_MULTIPLIER = 2` `machinery.ts:83`; Night pass `wearFactor = freezing ? COLD_WEAR_MULTIPLIER : 0.5` `machinery-system.ts:218`; completion tick uses fixed 0.5 `scheduler/index.ts:1597-1600` | pass, with a completion-tick exception |
| Service due at 100 engine-hours / 500 km; cost 2% + 12,000¢ | source-verified | `MACHINE_SERVICE_INTERVAL_HOURS = 100` `machinery.ts:151`; `MACHINE_SERVICE_DISTANCE_KM = 338` (`:338`); `machineHoursUntilService` `:155-163`; `machineMaintenanceCostCents` `:165-172`; `runScheduledMaintenance` `machinery-system.ts:1139-1235` | pass for hours; 500 km only applies to realism odometer (`recordMachineDistanceKm` `machinery.ts:1375-1390`) |
| `breakdownHazard` formula and 0.6 cap | source-verified | `machinery.ts:200-211` (helper cap 0.25); Night adders + cap 0.6 `machinery-system.ts:204-217` | pass |
| `machineWorkRateFactor` 1 at >=70, 0.8–0.9 at 40–69, grounded below 40 | source-verified | `machinery.ts:213-221` (below 40 clamps to 0.8, not 0); grounding enforced separately by `machineGrounded` `:401-403` | pass with documented clamp |
| Work-rate reduces real bales made | committed-artifact intent vs source | `productiveHours` in `scheduler/index.ts:598-602` slows progress; `baleForage` quantity uses `order.acres × yield` (`forage.ts:485-495`) | **partial** (BALER-013) |

## Full trace

- **Public tool/action + exact schema** — `schedule_maintenance` `tools/registry/machinery.ts:639-678` (phase `E`, key `machineId`); `configure_machine`/`repair_machine` expose condition state; no public wear setter [source-verified].
- **Registration / availability predicate** — `schedule_maintenance` registered once (order 47); `MAINTENANCE_ALREADY_SCHEDULED` guard at `machinery.ts:658-664` [source-verified].
- **Handler** — `schedule_maintenance` stamps `maintenanceScheduled` and reports `machineMaintenanceCostCents` without debiting cash (`:665-675`) [source-verified].
- **Engine mutation** — Night `runScheduledMaintenance` restores to 100, resets `lastServiceEngineHours`, clears the flag and posts `repairs`/`cash` (`machinery-system.ts:1151-1213`); insufficient cash defers with `MAINTENANCE_DEFERRED` notice (`:1165-1187`) [source-verified].
- **Scheduler / Night caller** — wear/breakdown drawn in `machinery-system.ts:160-260` using `operatingOrder.lastProgressHours`; scheduler wear posts cost on completed orders `scheduler/index.ts:1577-1610`; `runTick` order `tick.ts:26-43` has scheduler before machinery [source-verified].
- **Persisted state + invariants** — `machine.condition`, `engineHours`, `mudWorkHours`, `weatherWearDeltaPct`, `outOfService`, `readyTick`; safe-integer condition bounds in `state/invariants.ts:892-902` [source-verified].
- **Observation / alert** — `get_machinery_status` reports `condition`, `hoursUntilService`, `grounded`, `mudWorkHours`, `weatherWearDeltaPct` (`tools/registry/machinery.ts:239-299`); breakdown pause alert names `repair_machine`/`activate_work_order` (`lat.md/tools.md:21-24`) [source-verified].
- **Ledger / NAV settlement** — wear posts `repairs` debit / `cash` credit (`scheduler/index.ts:1234-1245`); service posts once at Night; `resaleValueCents` recomputed from full-condition basis `machinery.ts:286-315` [source-verified].
- **Exact source symbols** — `applyMachineWear`, `weatherWearMultiplier`, `machineHoursUntilService`, `machineMaintenanceCostCents`, `breakdownHazard`, `machineWorkRateFactor`, `rollBreakdown` (`machinery.ts:95-118,155-172,174-198,200-211,213-221,224-241`); `runScheduledMaintenance` (`machinery-system.ts:1139-1235`).
- **Evidence class** — [source-verified] code; [committed-artifact] intent; runtime **not re-probed**.

## Gates

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass | schedule/status tools registered once [source-verified] |
| Reachable | Pass | maintenance flag and cash gate [source-verified] |
| Executed | Pass | Night pass rolls breakdown and wear [source-verified] |
| Effective | Partially | condition changes work-rate time, not bale yield |
| Observable + recoverable | Pass | specific codes/notices and recovery hint [source-verified] |
| Settled + durable | Pass | wear/service postings balanced and persisted [source-verified] |
| Repeatable + economical | Not verifiable | no fixed-seed run [source-verified] |

## Findings raised here

BALER-013 (Medium), BALER-017 (Low), BALER-006 (Critical, stage 8 interaction with stored resale). See `findings-and-fixes.md`.
