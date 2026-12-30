# Stage 6 — Wear, service and breakdown

**Stage verdict: Partially functional** — wear, service, breakdown and work-rate
are live; the implement calibration fuel uplift is not fully wired (see
**CH12-001**).

## Evidence matrix

| Gate | Source (exact symbol) | Result | Evidence class |
|---|---|---|---|
| Wear formula | `applyMachineWear` (`engine/machinery.ts:250-281`) | `min(5, hours × wearFactor × 0.1 × weatherMultiplier × (1 + overload))`; increments `engineHours`; recomputes resale | source-verified |
| Cold wear | `COLD_WEAR_MULTIPLIER = 4` (`:154`), used in `machinery-system.ts:472` with mild 0.5 | cold-season work wears ×8 versus mild for the plow | source-verified |
| Weather wear | `weatherWearMultiplier` (`:166`) | mud ×2.5, frozen ×1.6, forced ×1.5; persisted `mudWorkHours`, `weatherWearDeltaPct` | source-verified |
| Service interval | `machineHoursUntilService` (`:227`), `MACHINE_SERVICE_INTERVAL_HOURS = 100`, `MACHINE_SERVICE_DISTANCE_KM = 500` | remaining engine hours / km until service | source-verified |
| Odometer | `applyMachineOdometer` (`machinery-system.ts:2518`) | runs every phase in every ruleset; includes tractor-drawn implements via `workingMachineId` | source-verified |
| Service cost | `machineMaintenanceCostCents` (`engine/machinery.ts:243`) | dealer quote for the condition gain to 100, floored at the NAV uplift; no NAV mint | source-verified |
| Night service | `runScheduledMaintenance` (`machinery-system.ts:2829`) | explicit booking or crossed 100 h / 500 km triggers at Night; insufficient cash defers with no partial posting; resets hours/odometer | source-verified |
| Breakdown | `breakdownHazard` (`:288`), `machineBreakdownProbability` | `min(.25, .01 + .15 × (100-cond)/100 × min(1, h/10))`, capped at 0.6 with neglect/cold uplifts | source-verified |
| Work rate | `machineWorkRateFactor` (`:362`) | 1 at ≥70; 0.8–0.9 linear 40–69 (0.8667 at 60); 0 below 40 | source-verified |
| Grounded state | `GROUNDED_CONDITION = 40`, `machineGrounded` (`:767`) | grounded plow is refused by the capability verdict; no work | source-verified |
| Structural break | `machinery-system.ts:459-500` | Night-only `till_soil`/`deep_till` shank break curve on the implement, separate from tractor engine hours | source-verified |
| Acceptance | `equipment-chisel-plow-12ft.test.ts` | plow wear at Night; forced ×1.5 wear; 500 km odometer service; no plow tank; maintenance preview equals Night charge | committed-artifact |

## End-to-end trace

1. **Exposed** — `get_machinery_status` publishes condition, `engineHours`,
   `hoursUntilService`, `dueInKm`, `grounded`, `maintenanceScheduled`,
   `mudWorkHours` and `weatherWearDeltaPct`; `schedule_maintenance` is the
   explicit service booking.
2. **Reachable** — the opening plow starts at condition 60, `engineHours: null`
   and `lastServiceEngineHours: 0`, so `hoursUntilService` is 100. It stays
   serviceable until 100 engine-hours accrue (≈11 full 40-acre passes).
3. **Executed** — every tick on which a till order progresses, the Night phase
   finds the bound plow through `workingMachineId` and calls `applyMachineWear`
   with `hours`, `freezing ? 4 : 0.5`, weather context and any fouling uplift.
   The same tick rolls `breakdownHazard` for the plow's condition and calls
   `applyMachineOdometer`. When `machineServiceOverdue` is true,
   `runScheduledMaintenance` posts the service debit and heals condition to 100.
4. **Effective** — a 9.11 h mild pass removes ≈0.46 condition points from the
   plow (0.5 × 0.911); a freezing-day pass removes ≈3.64 points (4 × 0.911).
   At 60 condition, `machineWorkRateFactor` = 0.8667 and
   `breakdownHazard(60, 9.11)` ≈ 0.0639 before cold/neglect uplift. After 100 h
   the plow's service cost is the dealer quote for the condition gain
   (at condition 60 and a 450,000¢ recomputed resale basis, the gain-to-100
   quote is 450,000 × 40/100 = 180,000¢), so wear is not free.
5. **Observable** — `SERVICE_DUE` notices name `schedule_maintenance`; the
   status read shows `dueInHours`, `dueInKm` and `grounded`; a broken plow is
   flagged `outOfService`, `readyTick`, `repairTimeDays` and
   `partsStatus`.
6. **Settled** — service posts one `repairs`/`cash` ledger pair; wear changes
   resale through `withRecomputedResale`; condition, hours and odometer persist
   and are checked by invariants.
7. **Repeatable** — service intervals reset and re-arm; winter wear is
   re-evaluated per pass; a plow that crosses condition 40 grounds and refuses
   further tillage until repaired.

## Notes and gaps

- **CH12-001 (Medium)** — `regimeFuelUplift` is missing the implement in the
  machinery tick tank draw; the `cultivator_depth` 3 % / `tyres` 8 % fuel
  uplift does not affect the tractor's tank burn.
- **CH12-008 (Low)** — `applyMachineWear` has no per-event lower bound other
  than the 5-point cap: a single very long pass could still cap at 5 condition
  points, which is intended, but the plow's wear is driven by *tractor* hours
  (the order's `machineId`), not by acres; the same hours accrue to the plow
  only while the till order is active, which matches the design.
- The plow's `lastServiceEngineHours` is initialized from `engine_hours ?? 0`,
  so the opening unit's 100-hour clock starts at 0 rather than at a legacy
  high reading.
