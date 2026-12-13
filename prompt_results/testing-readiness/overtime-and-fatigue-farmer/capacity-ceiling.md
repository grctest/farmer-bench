# Path: capacity ceiling

Scope: whether overtime can bypass crew capacity and whether the reserve binds.
Docs: `lat.md/scheduler.md#Capacity`, `#Crew capacity caveat`.

## Slot derivation

- `phaseCapacity` multiplies window hours by crew/machine/truck counts
  (`src/farmbench/engine/scheduler/capacity.ts`, documented in
  `lat.md/scheduler.md#Capacity`).
- `capacityResourcesForState` derives crew as `1 + employed`,
  `effectiveCrewHoursFactor` from onboarding and instruction clarity, machines
  from the serviceable fleet, trucks from serviceable grain trucks, and
  `fatigueMultiplier` from owner wellbeing
  (`capacity.ts:362-427`, fatigue at `:420`).
- `schedulableCrewSlots(effectiveCrew, reserveHoursPerDay)` returns
  `effectiveCrew` when the reserve is zero, else `max(1, effectiveCrew - 1)`,
  and 0 for no crew (`capacity.ts:700-713`).
- `availableSlotsFor` applies both the machine and crew bound
  (`capacity.ts:668-678`).

## Per-operator gate

Before dispatch, `operatorEligible` (`scheduler/index.ts:281-340`) checks:

- owner fatigue < 90 and haul CDL/distance rules (`:294-311`),
- `workerAvailable(worker, order.lastProgressHours)` (`:321`),
- `workerWithinDailyShiftCap(...)` against the persisted daily seam (`:326-329`),
- specialty/skill/certification gates (`:335-...`).

`recordOperatorHoursWorked` accumulates the day's hours
(`src/farmbench/engine/labor.ts:562-593`) and the Night pass clears the seam
(`:596-610`). `dailyLaborCycle` caps a day at
`shiftHours * DAILY_SHIFT_CAP_MULTIPLIER` (1.5) for the cycle's fatigue and
overtime premium (`labor-system.ts:172-204`, `:129-130`).

## Assessment

PASS for objective 4: overtime is bounded to 1.5x shift by the shared daily
seam, and dispatch refuses beyond it. Two capacity notes are recorded:

- F2: the capacity fatigue multiplier reads only owner wellbeing, so hired
  hands at 89 fatigue still count as full crew slots; the per-worker gate lives
  in dispatch, not in the slot count (`capacity.ts:403-425` vs
  `scheduler/index.ts:321-329`).
- F3: `schedulableCrewSlots` itself is fatigue-blind and only reserves one
  slot; callers must not treat it as the availability authority
  (`capacity.ts:695-713`).

Runtime behaviour not re-probed.
