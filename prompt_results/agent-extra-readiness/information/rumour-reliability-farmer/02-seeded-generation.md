# 02 — Seeded generation

**Stage question:** does `seededBriefingRumours` produce deterministic,
non-empty rumours under a fixed `--seed 1`?

## What works

- `seededBriefingRumours` (`src/farmbench/engine/info-network.ts:349`) maps over
  the 7 tags in `BRIEFING_RUMOUR_TAGS` (price, local_yield, elevator_queue,
  contractor_availability, land_equipment_sale, programme_deadline,
  weather_claim).
- Every draw rides the `advice` RNG stream, keyed by crop year/day/tag
  (`uniform(seed, 'advice', observedDay, ...)`), so it is reproducible and
  independent of the market/settlement streams.
- The live caller is the `get_observation` handler
  (`src/farmbench/tools/registry/observe.ts:370`); `townBoardRumours` is the
  UI-only projection (`src/farmbench/engine/info-network.ts:837`, called by
  `src/_elysia/app/src/sessions/observation.ts:6122`).
- Phase-gated never: rumours are generated the same way at every phase.

## Runtime probe (seed 1)

| Check | Result |
|---|---|
| `seededBriefingRumours('1', 0, 1, undefined, market).length` | `7` |
| Same call twice, JSON equality | `true` |
| Seed `'1'` vs seed `'2'` | differs (`true`) |
| Day 1 price claim present | `false` (no closes yet; `claimDay: 0`) |
| Day 4–8 price claim present | `true` from day 4 (e.g. `hog` unchanged, `alfalfa` unchanged, `wheat` down, `hay` up, `cut_flowers` up) |
| `stateChange` on every item | `false` |

## What is broken or missing for an AI agent

1. **Price claims do not appear on day 1** because
   `seededPriceRumourClaim` requires ≥2 recorded closes at or before
   `claimDay` (`info-network.ts:261-268`). On day 1 `claimDay` is 0 and the
   close history is empty. The rumour is still emitted; it just has no claim.
   This is expected but means any always-day-1 script must handle `claim`
   being absent.
2. **The claim subject is drawn from every market subject, not the farm's
   crops.** The probe showed subjects `hog`, `alfalfa`, `wheat`, `hay`,
   `cut_flowers` on days 4–8 for a corn/livestock start. An agent cannot act on
   a price rumour about a product it does not grow or hold.
3. **Rumour count is fixed at 7 per day** with no dedupe or "no news" state;
   the same tags appear every day, which may read as constant background noise
   rather than a briefing.

## Fixes

- For actionability, restrict `subjects` in `seededPriceRumourClaim`
  (`info-network.ts:271-283`) to market subjects the farm can trade (crop ids
  in `state.fields`, products in inventory), or include a `tradeable` flag.
- Document in the tool response that day-1 price rumours carry no claim.
- Consider a published "silent day" probability for non-price tags if the
  constant 7-row briefing proves noisy for agents.

## Evidence

- `source-verified`: `info-network.ts:349-399`, `info-network.ts:261-326`,
  `tools/registry/observe.ts:370`, `_elysia/app/src/sessions/observation.ts:6122`.
- `runtime-probed`: P2 in [verification.md](verification.md).
