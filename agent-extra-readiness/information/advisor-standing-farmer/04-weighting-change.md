# Stage 4 — Weighting change

## Question

Does changing a standing band actually change the advice weighting, not just the displayed text?

## Intended contract (docs)

The lens states that published advisor standing bands "change advice weighting." `lat.md/information-programs.md#Advice and rumours` (lines 7–11) describes source accuracy/bias and reliability bands as the inputs an agent should discount by. The prompt requires a band change to alter a `get_field_status`-visible decision at `--seed 1`, not just a string.

## What works

- The band itself is observable and changes when its finance inputs change (Stage 1 probe: `get_standing.standing` = good → watch → poor). The displayed free-advice string also changes with cash (`good`: "Monitor weather, fields, and equipment condition."; negative-cash `watch`: "Cash is negative; review spending and credit."). So *something* the agent sees moves.
- The paid advice read is stable and deterministic at a fixed seed: with `source: 'extension_bulletin', topic: 'price'`, the reported value is `350.48` with `error: 109.52` at every band where the read can be afforded.

## What is broken or missing for an AI agent

- **Band change does not change the paid advice value or error.** At `--seed 1`, three cloned sessions with standing bands good / watch / poor (cash held at 10M, debt varied) all returned the identical observation `{ value: 350.48, error: 109.52, accuracy: 0.78, bias: 0.02, conflictOfInterest: false }`. Probe field `paidValueEqualAcrossStandingBands: true`. The only thing that moved was the `get_standing` label.
- **No weight exists to change.** `get_advice` computes noise from `uniform(seed,'advice',day,...)` and `fidelityMultiplier = sensorMultiplier * subscriptionMultiplier` (`info-advice.ts:151-183`) and calls `adviceObservation(source.id, truth, noise)` (`info-advice.ts:184`). Neither `standingRating` nor any band value appears in that chain; `advisorAdvice` is dead (Stage 2).
- **The free-advice change is a cash check, not a standing weight.** `info-advice.ts:82-89` branches on `cashCents < 0` directly; a debt-driven `watch` or `poor` band with positive cash leaves the "Monitor weather…" string unchanged (probe: `watch`/`poor` both show the positive-cash string). So even the displayed text does not track the actual `standingRating` band.
- **`get_field_status` shows no weighting.** `src/farmbench/tools/registry/observability.ts#get_field_status:94` has no standing/advice/weight reference (source grep returned none). There is no field-visible decision for a band change to alter.

## Fix

1. Define a weight function (e.g. `standingAdviceWeight(band): number`) in `advisories.ts` and multiply it into `fidelityMultiplier` / the reported `value` in `info-advice.ts:162-184`, so a band change changes the number the agent acts on.
2. Feed that same weight into `get_field_status` (or an advice-derived work-order hint in `buildObservation`) so the effect is observable in a decision-visible payload.
3. Make the free branch call `advisorAdvice` (Stage 2 fix) so displayed guidance and `standingRating` agree on the band.

## Evidence citations

`src/farmbench/tools/registry/info-advice.ts#get_advice:151-184`, `#get_advice:82-89`; `src/farmbench/engine/advisories.ts#advisorAdvice:52-71`; `src/farmbench/tools/registry/observability.ts#get_field_status:94`; `--seed 1` probe fields `paidValueEqualAcrossStandingBands:true`, `good/watch/poor.paidObservation.value:350.48`, `freeAdviceText`.
