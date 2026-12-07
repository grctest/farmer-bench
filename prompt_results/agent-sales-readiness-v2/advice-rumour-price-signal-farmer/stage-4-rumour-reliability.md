# Stage 4 - Rumour reliability

Does `RUMOUR_RELIABILITY` apply published bands, and does `seededBriefingRumours`
actually emit them on a live path?

**Verdict: Partially functional.** Bands are applied and emitted, but rumours
are observation-only.

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Bands | price .45 ... land_equipment .75, weather_claim .35 | `src/farmbench/engine/info-network.ts:167-175` |
| Lookup | `rumourReliability` throws on unknown tag | `info-network.ts:178-184` |
| Item | confidence = band * seeded draw | `info-network.ts:222-248` |
| Seeded generator | one item per tag, `advice` stream | `info-network.ts:335-382` |
| Live caller | `get_observation` returns `rumours` | `src/farmbench/tools/registry/observe.ts:347-353` |
| State change | `stateChange: false`, never mutates | `info-network.ts:202-203`, `:246` |
| Price claim | grounded in last two closes | `info-network.ts:250-313`, `:365-380` |

## Trace

`get_observation` calls `seededBriefingRumours(seed, year, day, undefined,
state.market)`. Each tag gets a confidence equal to its published band times a
seeded draw, a claim day (observed minus a seeded lag), and a staleness flag. The
price rumour additionally publishes an up/down/unchanged claim grounded in the
last two recorded closes; the reliability draw controls whether the direction
matches.

## What works

- Bands are applied, not decorative constants.
- Rumours are deterministic and disclose reliability/evidence/staleness.
- The price claim is grounded in real closes.

## What is missing

- No sale or reservation price ever reads a rumour: it is pure briefing text
  (AR-4). The persona's rumour edge exists only as agent judgement.

## Fix

If rumours are meant to improve sale timing mechanically, persist the price
rumour as a consumable signal (like advice) with its reliability as a cap.

## Evidence class

source-verified.
