# Stage 2 - Seeded generation

Verdict: **works**. Under a fixed seed the briefing produces a deterministic,
non-empty list of rumours with no state mutation.

## What the stage promises

`seededBriefingRumours` should produce deterministic, non-empty rumours under a
fixed `--seed 1`.

## What the code does

- `src/farmbench/engine/info-network.ts#BRIEFING_RUMOUR_TAGS` (334-342) lists
  seven tags: price, local_yield, elevator_queue, contractor_availability,
  land_equipment_sale, programme_deadline, weather_claim.
- `src/farmbench/engine/info-network.ts#seededBriefingRumours` (349-396) maps
  every tag to one `rumourItem`, drawing one uniform per tag on the `advice`
  stream keyed by `(yearIndex, observedDay, tag)` - no new RNG stream.
- The claim day is `observedDay - (1 + floor(u*4))` (357-372), i.e. 1-4 days
  behind observation; `stale` is `observedDay - claimDay > 2` (259).
- For `price` with a market supplied, `seededPriceRumourClaim` (264-327) picks a
  subject from the last two recorded closes at or before the claim day and emits
  a directional claim (`RumourPriceClaim`, 219-226).
- `stateChange: false` on every item (260): generation never mutates the farm.

## What works

- The output is always seven items - non-empty by construction.
- Determinism follows from the stateless `uniform` hash
  (`src/farmbench/core/rng.ts:96-120`): same seed/day/year gives the same list.
- The live caller passes the run seed and the market
  (`src/farmbench/tools/registry/observe.ts:347`), so price claims are grounded
  when closes exist.

## Notes

- Because the seed is published (see RR-02), "deterministic" also means
  "recomputable" by the agent.
- Runtime: **not re-probed**.
