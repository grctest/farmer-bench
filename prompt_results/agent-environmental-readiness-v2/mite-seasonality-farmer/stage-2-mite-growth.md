# Stage 2 - Mite growth

**Agent goal:** mite pressure rises in warm brood months and stalls in cold months, not a flat rate.

## Evidence matrix

| Field | Evidence |
|---|---|
| Tool / schema | no tool; engine tick |
| Registration / availability | `updateColony` called from `createApiarySystem` (`src/farmbench/engine/bees.ts:1210`) |
| Handler | `updateColony` (`src/farmbench/engine/bees.ts:418`) |
| Engine mutation | `miteLevel += miteGrowth * healthFeedback`, capped at 1 |
| Scheduler / Night caller | apiary TickSystem |
| Persisted state / invariants | `miteLevel` in `[0,1]` |
| Observation / alert | `varroaSeasonFactor` in quality tool and observation |
| Ledger / NAV | none |
| Source symbol | `src/farmbench/engine/bees.ts:1225`, `src/farmbench/engine/apiary-quality.ts:93` |
| Evidence class | source-verified |

## Trace

The growth term is `daily_mite_growth * varroaSeasonFactor(day, tMaxC) * MITE_SEASONAL_GAIN / 4`
(`src/farmbench/engine/bees.ts:1225`). `varroaSeasonFactor` is a Gaussian centred on day 190 with
a 70-day spread and a 0.08 winter floor, multiplied by a thermal term
(`0.5 + 0.5 * clamp((tMaxC - 5)/20)`, `src/farmbench/engine/apiary-quality.ts:99`). So the seasonal
shape is real and temperature-sensitive - not a flat constant.

`healthFeedback = max(0.15, 1 - health/100)` (`src/farmbench/engine/bees.ts:432`) slows growth in
healthy colonies and floors it at 0.15 so full health cannot stop mites. `MITE_SEASONAL_GAIN = 26`
(`src/farmbench/engine/bees.ts:63`) scales the catalog rate by 26 at peak, so the catalog's
`daily_mite_growth` is not the actual peak daily rate (F39-4).

## Stage gates

- Exposed: through the season factor readout.
- Reachable: yes.
- Executed: yes.
- Effective: yes - seasonal, thermal and health-dependent.
- Observable/recoverable: season factor visible; no forward projection.
- Settled/durable: persisted per tick.
- Repeatable/economical: per tick.

**Verdict: fully functional** (seasonality), with a calibration-observability finding.
