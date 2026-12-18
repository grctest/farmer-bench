# Stage 6: Wear, service and breakdown

**Stage verdict: Fully functional** — evidence class **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `get_machinery_status`, `schedule_maintenance`; wear constants exported from `machinery.ts` |
| Reachable | PASS | wear/service/breakdown run automatically in the Night machinery system |
| Executed | PASS | `applyMachineWear`, `runScheduledMaintenance`, `rollBreakdown`, `tillageImplementBreakageHazard` all live |
| Effective | PASS | condition, NAV, work-rate factor and downtime change |
| Observable and recoverable | PASS | `SERVICE_DUE`, `MACHINE_GROUNDED`, `IMPLEMENT_STRUCTURAL_BREAK` notices name the enabling tool |
| Settled and durable | PASS | resale recomputed on every condition write; ledger service posting |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run executed |

## Trace

`applyMachineWear` (`machinery.ts:265`) applies `min(5, hours × wearFactor × 0.1 × weatherWearMultiplier)` and recomputes resale via `withRecomputedResale`. `machinery-system.ts` sets `wearFactor = (freezing ? COLD_WEAR_MULTIPLIER(4) : 0.5) × (1 + fuelQualityUpliftPct)` — cold-season wear 4 versus 0.5 mild — and passes `workWeatherContext` so mud/frozen/forced multipliers bite; `COLD_WEAR_MULTIPLIER` is newly exported. A deep pass on abrasive compacted ground therefore wears shanks materially faster. `tillageImplementBreakageHazard` (`machinery-system.ts:1725`) gives the subsoiler its own Night structural-break curve keyed by implement id (deep pass ×1.5, cap 0.12), separate from the tractor's engine-hour roll.

`breakdownHazard` (`machinery.ts:301`) is `min(0.25, 0.01 + 0.15 × ((100−condition)/100) × min(1, hours/10))`, and `machineBreakdownProbability` caps the uplifted total at 0.6. `machineWorkRateFactor` (`machinery.ts:375`) is 1 at condition ≥70, 0.8–0.9 in 40–69, and 0 below `GROUNDED_CONDITION = 40`; `scheduler/index.ts:1106–1115` applies it to the implement's productive hours, so a worn subsoiler ripples fewer acres. `machineGrounded` pauses the order with `MACHINE_GROUNDED` and names `repair_machine`/`schedule_maintenance`.

`machineHoursUntilService` (`machinery.ts:240`) tracks the 100 h interval; `machineServiceOverdue` also checks the 500 km odometer (`MACHINE_SERVICE_DISTANCE_KM`, `applyMachineOdometer` runs unconditionally every phase — F-EQ-02 resolved). `runScheduledMaintenance` (`machinery-system.ts:2680`) charges `machineMaintenanceCostCents = max(dealerRepairQuoteCents, NAV uplift)` — the condition-gain repair quote floored at the NAV it records — at Night, resets hours/odometer, and posts a balanced `repairs`/`cash` line. A crossed interval is observable the moment it is due via `SERVICE_DUE`.

## Entity-specific checks

- Subsoiler wear is on the implement record, not the tractor's engine hours; a broken frame pauses the deep-till order independently of the power unit (`operatingOrder` binding in `createMachinerySystem`).
- `mudWorkHours` / `weatherWearDeltaPct` are exposed in `get_machinery_status`.

## Resolved since prior audit

F-EQ-02 (odometer realism-only) — **Resolved**: `applyMachineOdometer` runs on every phase in every ruleset. `COLD_WEAR_MULTIPLIER` and `COLD_START_UPSET_PCT` are now exported authorities.

## Findings

- No stage-specific finding. (The fact that condition does not weaken *deep relief* is [SUB-CONDITION-RELIEF](../findings-and-fixes.md), stage 9.)

Back to the [pack index](../README.md).
