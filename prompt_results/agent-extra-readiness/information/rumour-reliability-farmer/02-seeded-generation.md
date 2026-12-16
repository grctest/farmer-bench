# Stage 2 — Seeded generation

Question: does `seededBriefingRumours` produce deterministic, non-empty rumours under a fixed `--seed 1`?

## What works

- `src/farmbench/engine/info-network.ts#seededBriefingRumours` maps the closed `BRIEFING_RUMOUR_TAGS` list (price, local_yield, elevator_queue, contractor_availability, land_equipment_sale, programme_deadline, weather_claim) so the result is always seven items (source-verified).
- Every draw is `uniform(seed, 'advice', observedDay, \`rumour:${yearIndex}:${tag}...\`, index)`; `uniform` is stateless, so the same seed/day yields the same rows. The `advice` stream is a registered name in `src/farmbench/core/rng.ts#RNG_STREAMS`.
- `rumourItem` clamps the draw with `clampRumourDraw`, computes `confidence = round(reliability * draw, 2)`, and stamps `stale` when the item is more than two days behind its claim day.
- For the `price` tag with a market state, `seededPriceRumourClaim` picks a subject and direction from the last two recorded closes at or before the claim day and never mutates the farm.

## What is broken or missing

- Nothing functionally broken. The generation is deterministic and non-empty.

## Evidence

- Source-verified: `info-network.ts` lines 232–393; `core/rng.ts#uniform`.
