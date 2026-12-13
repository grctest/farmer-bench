# Findings and fixes - machine operator specialty

All findings **source-verified** (seed 42, current ruleset, canonical opening, 365-day horizon; no
runtime probe). Summary: **0 Critical · 0 High · 0 Medium · 5 Low**.

The qualification, machine-capability, service, cold/fuel, combine and header loops are all live and
consequential; the findings are localized drift.

---

## MO-01 (Low) - Operator skill does not modulate breakdown or wear

- Evidence: `machineBreakdownProbability`/`breakdownHazard` read machine state, regime, neglect
  ledger and PPE only (machinery-system.ts:400-470); no worker skill input. Skill reaches settled
  value through `workerSkillFactor` (crop-completion-harvest.ts:1263).
- Impact: a low-skill operator incurs a lower grade but not more breakdowns, unlike the prompt's
  "reduces the losses a low-skill one incurs" for machine failure.
- Fix: pass `workerSkillFactor(state, order.operatorId)` into `breakdownHazard` (or a `operatorFactor`
  parameter) in `machinery-system.ts`.
- Positive regression: the same machine breaks more often with a 0.6-skill operator than a 1.5 one.
  Negative regression: a no-catalog owner run is bit-identical.

## MO-02 (Low) - Contractor fallback is advisory, not automatic

- Evidence: scheduler/index.ts:1354-1378 emits `CAPACITY_SHORTFALL` with `hire_contractor`; the order
  stays queued. Contractor booking/settlement lives in `hire-contractor.ts` and
  `settleDueContractorBookings`.
- Fix: optionally auto-route a queued order to a contractor when a priced quote is available,
  or document the manual path as intended in the notice text.
- Positive regression: a config-enabled run books the contractor and the work completes.
  Negative regression: with no contractor capacity the order stays queued.

## MO-03 (Low) - The specialty lives on the worker seam and is role-free

- Evidence: [[src/farmbench/engine/state/foundation-seams.ts#WorkerSeamState]] (376-451);
  `setWorkerSpecialty` has no role check (workforce.ts:959-980).
- Fix: bind specialties to compatible roles (or document the seam as canonical).
- Positive regression: a role-incompatible assignment is refused. Negative regression: a livestock hand gets `machine_operator` when intended.

## MO-04 (Low) - Hire-market and wage-band drift

- Evidence: `hireMarketCandidate` is role-agnostic (labour-management.ts:717-770); `pay_bonus` raises can exceed the band (labor.ts:2017-2053; task-assignments.ts:613-630).
- Fix: key the market draw by role; clamp raises to the band.
- Positive regression: different roles see different asks; a raise past 3,200 is clamped.
  Negative regression: a within-band raise applies exactly.

## MO-05 (Low) - Night standing-duty hours escape the daily band

- Evidence: labor-system.ts:774-793 (`bookedHours = max(...)`), no `workerWithinDailyShiftCap` in
  `advanceStandingDuties`, double fatigue, and a double overtime premium when duty hours exceed the shift.
- Fix: sum the day, cap at 1.5x shift, price straight and overtime once, write fatigue once.
- Positive regression: 8 order hours + 4 duty hours caps at 12. Negative regression: stacked duties
  report `excessHoursIgnored` without extra pay.
