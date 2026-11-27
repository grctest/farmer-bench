# Stage 5 — Compounding

**Verdict: A compound factor is computed and stamped, but it does not amplify crop stress.** Overlapping hazards are priced in notices and financial event loss only.

## Design intent

`lat.md/events-markets#Events` mentions compound campaigns; the persona expects the dome to interact with other events via a compound factor.

## Traced caller chain

`createEventSystem.run` counts `alreadyActive + triggered` (`events.ts:407-413`) → `compoundEventFactor(activeCount)` (`:813-819`, `min(2, 1 + (count-1)×0.25)`) → stamped onto each triggered event as `compoundFactor` (`:414-415`) → read by `eventSeverityMagnitude` (`:89-98`) and `eventLossCents` (`events-breadth.ts:126-140`) → notice at `events.ts:530-538`; observation at `observe-views.ts:1370-1371`.

## What works (source-verified)

- `compoundEventFactor` is bounded at 2 and neutral at ≤1 active hazard (`events.ts:813-819`).
- `eventSeverityMagnitude` multiplies severity magnitude by `max(1, compoundFactor)` and clamps to 1 (`events.ts:89-98`), so overlapping hazards amplify priced event loss.
- A notice discloses the overlap count and factor (`events.ts:530-538`).

## What is broken / missing for an AI agent (source-verified / runtime)

- No crop-side reader of `compoundFactor` exists (source scan: consumers are `events.ts:96,426,530`, `events-breadth.ts:126-140`, `observe-views.ts:1370-1371`). Agronomy reads `isEventActive`/`activeEventSeverity` only (`agronomy.ts:792-801,945-954,1197-1216`), so a dome plus drought does not compound crop damage.
- `[runtime-probed]` Seed `"1"` has zero catalogued events, so there is no overlap to compound in the example year; seed `"2"` has one `heat_wave` (day 50) and no dome.
- `EVENT_MAGNITUDE_CEILING = 1.5` (`events-breadth.ts:70`) and `compoundFactor` cap 2 use different scales; a compounded magnitude is recapped at 1 by `eventSeverityMagnitude`, so amplification above 1 cannot affect a 1.0-severity event.

## How to fix

Pass `event.compoundFactor` into the agronomy stress path (e.g. scale the flowering-heat loss or ET deficit for fields under an active compound window), and align the magnitude/compound ceilings in one published band. Add a seeded overlap test that shows a bigger crop loss with two active hazards than with one.
