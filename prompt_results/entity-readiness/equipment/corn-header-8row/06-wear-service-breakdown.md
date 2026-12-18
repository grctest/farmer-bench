# Stage 6 — Wear, service and breakdown

**Stage verdict: Fully functional**

Persona: seed `ch8-audit-seed-2026` (recorded, not executed), `standard`, 365-day horizon. Evidence class: **source-verified**; runtime behavior not re-probed.

## Evidence matrix

| Gate | Result | Evidence (file:symbol / lines) | Class |
|---|---|---|---|
| Condition starts 60 and degrades with use | Pass | `catalog/data/equipment.json` starting fleet condition 60; `engine/machinery.ts#applyMachineWear` 265–295 reduces condition from `hours × wearFactor × 0.1` (capped 5) and `withRecomputedResale`; `machinery-system.ts` 497/518 applies it per worked phase | source-verified |
| Header-specific breakage from cutting hours | Pass | `machinery.ts#isHeaderMachine` 341–345 (id contains `header`), `#headerBreakageHazard` 351–369 (`0.015 + 0.18 × conditionFactor × hoursFactor`, cap 0.25); `machinery-system.ts` 423–426 uses it instead of `breakdownHazard` for headers | source-verified |
| `breakdownHazard` consults condition | Pass | `machinery.ts#breakdownHazard` 301–311 `(100-condition)/100` × hours factor; `#machineBreakdownProbability` 317–335 layers neglect/cold uplifts capped 0.6 | source-verified |
| `machineGrounded` removes capacity | Pass | `machinery.ts#machineGrounded` 722–724 (`condition < GROUNDED_CONDITION 40`), `#machineWorkRateFactor` 375–382 returns 0 below 40; `scheduler/capacity.ts` 151/231/424 filters grounded machines; `resolveFleetBinding:103–115` refuses grounded | source-verified |
| Fuel burn reflects load | Pass (with Low caveat) | `machinery.ts#machineFuelBurnL` 1552–1583; `machinery-system.ts` 400–408; header-weight uplift caveat tracked as CH8-FUEL-LOAD | source-verified |
| Scheduled service reachable with cost/time | Pass | `tools/registry/machinery.ts#machineryToolEntries` `schedule_maintenance` 1610–1674 gates on `machineServiceOverdue`/odometer, returns `costCents` and `scheduledFor: 'night'`; `engine/shop.ts#openRepairJob/#completeRepairJob` use `repairDowntimeDays`/`repairQuoteCents` | source-verified |
| Pre-failure condition/service alert | Pass | `observe-alerts.ts` 1696–1711 `machine:condition_service` when condition < 70, severity high below 50, `enablingTool: repair_machine`; 1678–1685 laid-up alert | source-verified |

## End-to-end trace

1. **Public tool / schema.** `schedule_maintenance` (machinery domain, phase E) accepts `machineId`; `manage_shop` exposes parts/jobs; `get_machine_status`/`get_observation` read condition and service clocks. **Class:** source-verified.
2. **Registration / availability.** All registered once in `TOOL_REGISTRY`; `availableToolsForState` phase filters (`schedule_maintenance` E only). **Class:** source-verified.
3. **Handler.** `schedule_maintenance.invoke` rejects `SERVICE_NOT_DUE` with `hoursUntilService`/`odometerKm`/interval, else stamps `maintenanceScheduled` once (1631–1664); `repair_machine` handler (stage 7) restores condition. **Class:** source-verified.
4. **Engine mutation.** Night pass `createMachinerySystem` resolves fuel draw, rolls breakdown/header breakage, on failure stamps `outOfService`, `readyTick`, `repairTimeDays`, `partsStatus`, `workshopJobId` (484–509); otherwise applies wear and `withRecomputedResale` (518–528). **Class:** source-verified.
5. **Scheduler / Night caller.** `applyMachineOdometer` runs unconditionally every phase/ruleset (prior F-EQ-02 resolved); machine-fire roll on worked machines at Night; `pausedWorkOrderIdsForMachine` records operator-held orders for repair resume. **Class:** source-verified.
6. **Invariants.** `state/invariants.ts` finite bounds on condition/resale/engineHours and duplicate machine ids; `readyTick`/`outOfService` stamps do not break hashing. **Class:** source-verified.
7. **Observation / alert.** `machine:condition_service` before grounding, `machine:mud`, `machine:cold_start`, `get_machine_status` condition and resale quote via `realisticResaleValueCents` (`observe-views.ts:1894`). **Class:** source-verified.
8. **Ledger / NAV.** Wear/repair condition writes route through `withRecomputedResale` so NAV follows condition from one basis; Night service posts cost via the maintenance ledger path; repair parts+labour post once (stage 7). **Class:** source-verified.

## Resolved since prior audit

- **F-EQ-02 (odometer live only in realism ruleset)**: resolved — `applyMachineOdometer` runs unconditionally on every phase in every ruleset (`machinery-system.ts`).
- The prior "wear/service/breakdown" stage was Fully functional; this re-audit agrees.

## Findings

- No stage-6 finding. CH8-FUEL-LOAD (Low) is recorded at stage 5/verification only as a fuel-attribution nuance and does not affect the wear/breakdown loop.

## Verdict rationale

Wear from actual work, header-only breakage curve, condition-dependent hazard, grounding, service work order, pre-failure alert and single-basis NAV are all live with named callers. Fully functional. No runtime probe performed.

Back to the [pack index](README.md).
