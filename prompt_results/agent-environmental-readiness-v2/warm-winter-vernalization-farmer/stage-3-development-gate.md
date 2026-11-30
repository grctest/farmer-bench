# Stage 3 — Development gate

Purpose: check the flag blocks jointing/heading rather than merely annotating. **Verdict: working**

## Design intent

`lat.md/crops.md#Crop development` (GDD, photoperiod, vernalization). [committed-artifact]

## Source verification

- `phenology.ts:912-941` progress/satisfied; `:988-1014` `effectiveGddForDay` multiplies thermal GDD by the progress fraction.
- `agronomy.ts:702-723` passes persisted chill into `effectiveGddForDay`.
- `phenology.ts:433-447` `stageForGdd` derives machine stage from accumulated GDD.

## Runtime probe

- Unvernalized short-day GDD 10 -> 2.5; satisfied -> 7.5. [runtime-probed]

## What works

A short stand accumulates GDD at a third of the rate, so stage advance is genuinely blocked.

## What is broken or missing for an AI agent

No gap at this stage; the suspected advisory-only seam is resolved.

## How to fix

None.

## Evidence

[source-verified] + [runtime-probed].

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Functional: vernalizationSatisfied (:976) gates stageForStandGdd (:563) and is observable.
