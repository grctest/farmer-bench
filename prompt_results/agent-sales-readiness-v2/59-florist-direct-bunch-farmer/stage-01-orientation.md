# Stage 1 - Orientation

Do `buildObservation` and the channel reads expose flower lots, premium, standing, remaining
capacity, accepted grades, labour and certification gates before a sale?

## Gate verdict

**Partially functional.** Observation publishes flower lots and alerts; the channel terms are
catalog-readable. There is no dedicated `get_market_channels` tool (rg found none), so terms are
discovered through observation and the quote tools.

## Evidence matrix

| Trace item | Finding | Source symbol | Evidence |
|---|---|---|---|
| Flower lot slice | lot handling class drives the flower view | `src/farmbench/engine/observe-views-slices.ts:163` | source-verified |
| Cooling alerts | `flowerCoolingGate` readout | `src/farmbench/engine/observe-alerts.ts:2287` | source-verified |
| Channel terms | catalog channels loaded | `src/farmbench/catalog/data/markets/markets.json:100-132` | source-verified |
| Premium/standing | computed only inside `sell_direct` | `src/farmbench/tools/registry/market-channels.ts:894-936` | source-verified |
| Capacity readout | `remainingCapacity` returned after a sale | `market-channels.ts:1045-1048`, `:1254-1257` | source-verified |
| Labour minutes | catalog `labour_minutes_per_unit` (2) | `markets.json:110` | source-verified |
| Accepted grades | catalog list | `markets.json:109` | source-verified |
| Certification gate | `requires_certification` if present | `market-channels.ts:518-524` | source-verified |

## What works

- An agent can see flower lots, cooling status and the catalog's florist terms.

## What is broken

- Remaining capacity, standing and the florist premium are only returned after a sale attempt, not
  before it, so the agent cannot plan against them.

## Fix

Add a read-only `get_market_channels` (or an observation slice) that publishes, per channel,
`accepted_grades`, `capacity_unit`, `daily_capacity_units`, `remainingToday`, current standing and
the computed premium.
