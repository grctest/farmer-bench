# Stage 5 - Breakdown avoidance

Persona keeps machines out of breakdowns during work windows. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. Runtime **not re-probed**; breakdown rolls are seeded and therefore not reproducible in this source-only audit.

## Public surface and callers

| Element | Source | Live caller |
| --- | --- | --- |
| `applyMachineWear` | `src/farmbench/engine/machinery.ts:301-331` | `createMachinerySystem` wear pass (`machinery-system.ts:504,526`) |
| `breakdownHazard` | `machinery.ts:342-352` | `machinery-system.ts:442` |
| `headerBreakageHazard` | `machinery.ts:399-417` | `machinery-system.ts:441` |
| `rollBreakdown` | `machinery.ts:481-498` | `machinery-system.ts:492-499` |
| `machineGrounded` | `machinery.ts:758-760` | machinery pass, scheduler, repair tools |
| `coldStartFailureRisk` | `machinery.ts:1657-1663` (`COLD_START_UPSET_PCT = 0.25`, `1654`) | `machinery-system.ts:380-385,2664-2666` |
| `machineryNeglectUpliftWithLedger` | `machinery.ts:2212-2232` | `machinery-system.ts:446-449` |
| `completeReadyRepairs` | `machinery-system.ts:1071-1144` | every machinery tick (`272`) |

## Evidence matrix

| Gate | Evidence | Status | Source symbol | Class |
| --- | --- | --- | --- | --- |
| Exposed | all helpers exported and called from the Night/phase pass | pass | table above | source-verified |
| Reachable | wear only for a machine bound to an order that progressed this tick (`lastProgressTick === clock.ticks`, `lastProgressHours > 0`) | pass | `machinery-system.ts:284-341` | source-verified |
| Executed | breakdown pauses the bound order (`pauseWorkOrder`, reason `machine breakdown`), sets `outOfService`, `readyTick` 2 d (5 d below condition 20), `partsStatus`, `workshopJobId` | pass | `machinery-system.ts:500-517,539-610` | source-verified |
| Effective | condition, hours, weather, cold, neglect and PPE all move the probability through one capped resolver | pass | `machinery.ts:362-380`, `machinery-system.ts:439-453` | source-verified |
| Effective | grounded machine (< 40) stops the order and stops wearing | pass | `machinery-system.ts:347-356,646-657` | source-verified |
| Effective | dry tank pauses the order without charging wear/fuel | pass | `machinery-system.ts:425-432,519-525,596-608` | source-verified |
| Observable | `MACHINE_GROUNDED`, `IMPLEMENT_STRUCTURAL_BREAK`, `SERVICE_DUE`, cold/fuel notices | pass | `machinery-system.ts:634-670` | source-verified |
| Recoverable | ready-tick return of `outOfService` | pass | `completeReadyRepairs` (`1071-1144`) | source-verified |
| Recoverable | paused order resumes | partial - only persisted `repairResumeWorkOrderIds` (set by `repair_machine`, never by the shop or breakdown path); otherwise manual `resume_work_order` | `pausedWorkOrderIdsForMachine` (`1239-1253`), `machinery-repair.ts:301-316` | source-verified |
| No hidden auto-resume | operator pauses are never auto-resumed | pass by design | `lat.md/scheduler.md:71`; `carry-over.ts#autoResumeDecision` | source-verified doc + code |

## Trace

1. **Scheduler -> machinery.** The scheduler advances a bound order and stamps `lastProgressTick`/`lastProgressHours`. The machinery system maps over `state.machinery.machines` and finds the operating order for each machine, including an implement or header worked by the same order (`machinery-system.ts:330-341`).
2. **Gates before wear.** frozen ground -> pause; grounded -> pause; no hours or out-of-service -> no wear. A header rolls `headerBreakageHazard(hours)`; a power unit rolls `breakdownHazard(machine, hours)`; both are multiplied by `ppeHazardFactor(state)` (`machinery-system.ts:439-442`, `labour-compliance.ts:184-204`).
3. **Uplifts.** `machineBreakdownProbability` adds the neglect uplift only in the fuel/calibration regime and the cold-start risk in all regimes, capping at 0.6 (`machinery.ts:362-380`). Wear multiplier is `(freezing ? COLD_WEAR_MULTIPLIER(=4) : 0.5) * (1 + fuelQualityUpliftPct(machine))` (`machinery-system.ts:454-456`, `machinery.ts:206`).
4. **Fuel.** Burn uses catalog-aware `dieselQuoteCentsPerL` at work-order cost posting; at the machinery pass `machineFuelBurnL(hours, rate, uplift)` uses `regimeFuelUplift` (calibration + weight + fuel quality + deep-till) plus `terrainFuelUplift` capped at 1 total (`machinery-system.ts:392-421`, `machinery.ts:1621-1652`). A tank at reserve sets `lowReserve`; an empty tank sets `dry`, pauses the order and skips wear.
5. **Roll.** `rollBreakdown` draws `uniform(seed,'machinery',day, rngPhaseCoordinate(yearIndex,phase,'machine',machineId),0)` and compares with the probability (`machinery.ts:481-498`). A tillage frame gets a separate Night-only structural roll keyed by implement id (`machinery-system.ts:461-499`).
6. **Consequences.** Broken/structural-broken machines get `outOfService`, downtime and a workshop job; the bound order is paused by operator reason. A pivot fire additionally settles crop/operator/structure exposure (`settlePivotFireExposure`, `1786-2017`).
7. **Return.** `completeReadyRepairs` clears `outOfService` at `readyTick` and resumes exactly the persisted resume list. The shop/breakdown paths write no resume list, so orders stay paused for a manual resume - no hidden auto-resume, but also no automatic recovery.
8. **Value.** Wear and repair route through `withRecomputedResale`, so NAV follows condition (`machinery.ts:301-331,501-510,594-607`).

## Notes

- The wear pass never runs for idle machines, so a machine parked at low condition keeps it until a work order binds; grounded machines are paused before further wear.
- `machineGrounded` is a pure condition gate; it does not itself set `outOfService`, so a grounded machine can be repaired by either repair path.
- Preventive service is the cheapest way out of the grounded band (MSH-15), because it restores 100 condition for a flat fee.
