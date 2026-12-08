# Stage 1 - Orientation

Do `buildObservation` and the channel reads expose flower lots, premium, standing, remaining
capacity, accepted grades, labour and certification gates before a sale?

## Gate verdict

**Partially functional.** Observation publishes flower lots and alerts, and `get_market_channels`
publishes the catalog channel terms with live sold/remaining capacity. Standing and the
standing-scaled premium are still only visible after a sale attempt or through reputation reads.

## Evidence matrix

| Trace item | Finding | Source symbol | Evidence |
|---|---|---|---|
| Flower lot slice | lot handling class drives the flower view | `src/farmbench/engine/observe-views-slices.ts:163` | source-verified |
| Cooling alerts | `flowerCoolingGate` readout | `src/farmbench/engine/observe-alerts.ts:2287` | source-verified |
| Channel terms | catalog channels loaded | `src/farmbench/catalog/data/markets/markets.json:100-132` | source-verified |
| Channel read tool | `get_market_channels` publishes accepted grades, unit, capacity, sold/remaining and effective premium | `src/farmbench/tools/registry/quotes.ts:274-345`, registered at `:1184` | source-verified |
| Premium/standing | premium-scaled price and standing delta computed inside `sell_direct`; standing readable via `get_community`/`get_reputation` | `src/farmbench/tools/registry/market-channels.ts:894-936` | source-verified |
| Capacity readout | `remainingCapacity` readable before a sale and returned after one | `quotes.ts:305-335`; `market-channels.ts:1045-1048`, `:1254-1257` | source-verified |
| Labour minutes | catalog `labour_minutes_per_unit` (2) | `markets.json:110` | source-verified |
| Accepted grades | catalog list | `markets.json:109` | source-verified |
| Certification gate | `requires_certification` if present | `market-channels.ts:518-524` | source-verified |

## What works

- An agent can see flower lots, cooling status, the catalog's florist terms, and the channel's
  remaining daily capacity and effective premium before selling.

## What is broken

- Current standing and the standing-scaled portion of the premium are not published before a sale,
  so the agent cannot plan against the price it will actually receive.

## Fix

Extend the existing `get_market_channels` readout (do not add a duplicate tool) with current
standing and the standing-scaled premium per channel, alongside `accepted_grades`,
`capacity_unit`, `daily_capacity_units`, `remainingCapacity` and the certification gate it already
publishes.
