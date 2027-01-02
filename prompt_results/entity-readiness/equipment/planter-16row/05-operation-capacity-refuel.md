# 05 — Operation, capacity, buffers and refuel

**Stage verdict: Partially functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Tool / symbol | Evidence | Class |
|---|---|---|---|
| Rate authority | `src/farmbench/tools/registry-work-orders.ts` (`areaRateAcH`) | `acres_per_hour = 9` from the catalog row governs acres per order | source-verified |
| Advance math | `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder` | `workedAcres = min(remaining, hours × areaRateAcH)` | source-verified |
| Seed consumption | scheduler `consumeSeedInventoryForPlantOrder` | seed is consumed per order from inventory; shortage leaves order queued and emits `SEED_INVENTORY_SHORTFALL` (`enablingTool: order_input`) | source-verified |
| Seed buffer | (none) | no buffer sized by 9 ac/h is modelled; requirement is target population × field acres | source-verified |
| Operator hours | scheduler dispatch | consumes operator hours from phase capacity; `slipForOperator` shaves productive hours | source-verified |
| Attach/travel time | `checkMachineConfigure` (`ATTACH_SWITCH_HOURS = 0.5`, `SWITCH_TRAVEL_KMH`) | switch hours debited before productive hours; travel km computed | source-verified |
| Fuel | `src/farmbench/engine/machinery.ts#machineFuelBurnL` / `dieselQuoteCentsPerL` | fuel burn computed from the bound tractor's `fuel_l_per_hour`; planter `fuel_l_per_hour` is `null` | source-verified |
| No phantom fuel | `postWorkOrderCosts` | only machines with an onboard tank/consumption are charged; a tractor-drawn planter mints no implement fuel | source-verified |
| Capacity disclosure | `get_machinery_status` / `capacityTruthView` | publishes `workingWidthM`, `workingSpeedKph`, `acresPerHour` and implement-governed pace | source-verified |

## Trace

`create_planting_work_order` → `areaRateAcH = 9` → scheduler dispatch selects the
tractor, computes `productiveHours = hours × machineWorkRateFactor(tractor) ×
(1 − slip)`, debits `switchHoursPending` (0.5 h attachment) → `advanceWorkOrder`
advances `min(remaining, productiveHours × 9)` acres → `postWorkOrderCosts`
charges fuel through the bound tractor.

## Findings tied to this stage

- **F-P16-04** (Medium) — there is no seed buffer keyed to the 9 ac/h rate. A
  high-capacity planting day is bounded by the agent's up-front seed booking and
  the scheduler's per-order consumption, not by a rate-aware buffer; the prompt's
  "seed buffer sized for 9 ac/h" does not exist as a mechanic.
- **F-P16-01** (Medium, ownership) — the planter's own condition is not part of
  the rate; at 9 ac/h a 0.8 factor would be a large loss but is not realized for
  `plant` (see stage 06).

## Verdict rationale

Capacity, acre advance, switch time, operator hours and tractor-only fuel all
work. The absence of a rate-sized seed buffer is an advertised mechanic that is
not present, so the stage is partially functional.

## Implementation update (2026-12-30)

All findings tied to this stage are implemented and verified; see the "Implementation status" table in findings-and-fixes.md.
