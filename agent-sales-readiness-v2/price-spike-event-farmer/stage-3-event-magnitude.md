# Stage 3 — Event magnitude

The event magnitude ceiling must bound a meaningful, severity-sensitive bump rather than be dead code or a cosmetic cap.

## What works

- v1's dead-ceiling gap is fixed: `EVENT_MAGNITUDE_CEILING = 1.5` (`events-breadth.ts:70`) is consumed by `eventMagnitude` (`:56-67`) and by `market-system.ts:181` to clamp the bump. `severityMagnitude` (`events.ts:88-97`) scales low=0.4/medium=0.7/high=1, and the multiplier is `1 + min(0.5, eventMagnitude('price_spike','low') * severityMagnitude)` (`market-system.ts:171-186`).
- `tests/unit/engine/p0-markets-core-integrity.test.ts:337-382` asserts the multiplier respects the ceiling and that high severity produces a larger bump than low. `[[lat.md/events-markets#Event magnitude and breadth]]`

## What is broken or missing for an AI agent

- The bump is a **blanket multiplier on every price key**: `marketAfterEvent` maps over all of `steppedMarket.pricesCents` and multiplies each by `spikeMultiplier` (`market-system.ts:189-201`). The catalog event carries only `affected_systems:['markets']` (`events.json:31-39`) and no target commodity, so the agent cannot target a crop or attribute NAV gain to one market.
- `eventMagnitude('price_spike','low')` uses the static mid-band 0.8 and ignores the event's own severity string (`market-system.ts:176`; `events-breadth.ts:56-67`); severity sensitivity comes only from `eventSeverityMagnitude`. `stockOutImpact` (`events-breadth.ts:103-118`) remains an uncalled helper.

## How to fix

- Add affected crop ids to the event/seam and multiply only those profiles, persist per-crop `bumpCentsPerUnit`, and make `eventMagnitude` use the event's severity; collapse or call `stockOutImpact`.

## Evidence

- `events-breadth.ts:56-70,103-118`; `events.ts:79-97`; `market-system.ts:171-201`; `events.json:31-39`; `tests/unit/engine/p0-markets-core-integrity.test.ts:337-382`.
- Probe unrun (EIO); ceiling/severity verified by committed unit test and code.
