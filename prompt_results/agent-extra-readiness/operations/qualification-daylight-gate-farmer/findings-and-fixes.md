# Findings and fixes

Severity-ranked. Every finding cites a file/symbol pair with its live-caller chain. Runtime probes were not run in this batch (see [verification.md](verification.md)).

## Summary

| ID | Severity | Finding |
| --- | --- | --- |
| F1 | Low | Docs claim owner injury/retirement gate that the source does not implement |
| F2 | Low | Owner wellbeing gate differs between dispatch and activation |
| F3 | Low | Daylight is exposed only as a boolean per order |
| F4 | Low | Phase-length prefilter can exclude a short-shift hand for the whole phase |

Counts: Critical 0, High 0, Medium 0, Low 4.

---

## F1 - Owner eligibility claims exceed the source (Low)

**Evidence.** `lat.md/scheduler.md:63` says `operatorQualifiedForOperation` refuses "an injured or exhausted owner (fatigue ≥ 90), retired/deceased owners". The owner branch only checks fatigue and the haul CDL gate (`src/farmbench/engine/scheduler/index.ts:294-310`). `OwnerWellbeingState` has fatigue/sleepDebt/stress/consecutiveWorkDays/distress and no injury (`src/farmbench/engine/wellbeing-system.ts:21-36`), and `supervisorAvailable` explicitly exempts the owner from injury checks (`src/farmbench/engine/delegation.ts:65-74`). No retired/deceased check exists in the scheduler.

**Impact.** Documentation promises a gate that cannot fire; an AI reading the docs would misjudge owner availability.

**Fix.** Correct `lat.md/scheduler.md:63` to the implemented gates, or add the missing owner-lifecycle check if it is meant to exist.

## F2 - Owner wellbeing gate asymmetry (Low)

**Evidence.** Dispatch qualification refuses the owner only at `fatigue >= 90` (`index.ts:294-296`). The activation tool additionally refuses `ownerWellbeingScore(...) < 30` (`src/farmbench/tools/registry-work-order-activation.ts:264-277`). Both are live: activation via `activate_work_order`/`resume_work_order`, dispatch via `runScheduler` (`index.ts:1270`).

**Impact.** The scheduler can auto-bind an owner the tool would refuse (e.g., fatigue 80 with high sleep debt/stress). Two authorities, two answers.

**Fix.** Use one owner-eligibility helper in both paths (or document that auto-dispatch is intentionally laxer).

## F3 - Coarse daylight observability (Low)

**Evidence.** `daylightLegal` is a boolean derived from `fieldHours > 0` (`src/farmbench/engine/observe-views.ts:1662-1665`); `daylightHoursForRunDay` (`core/calendar.ts:184`) and the phase window are not published per order. The gate itself is the phase-level `overlapWithDaylight` (`engine/scheduler/capacity.ts:504-506`, `:1032-1046`).

**Impact.** The agent knows whether daylight exists but not how much remains, which matters near the edges of a phase.

**Fix.** Publish `daylightHours` and `fieldHours` (or the overlap) in the capacity/order readout.

## F4 - Phase-length prefilter in `availableOperatorIds` (Low)

**Evidence.** `availableOperatorIds` calls `workerAvailable(worker, fieldHours)` (`index.ts:1915-1924`), and `workerAvailable` rejects when `hours > shiftHours * 1.5` (`engine/labor.ts:465-476`). A hand with a 4-hour shift (cap 6 h) is excluded from a 8-hour phase window even though each order books only `HOURS_PER_ORDER_PHASE_TICK = 2` (`labor.ts:494`) and the per-order daily cap is checked again in `operatorQualifiedForOperation` (`index.ts:326-330`).

**Impact.** Over-conservative binding for short shifts; work queues with an eligible hand present.

**Fix.** Pass `HOURS_PER_ORDER_PHASE_TICK` (or the remaining daily headroom) instead of the full `fieldHours` to `workerAvailable`.
