# Verification - price-forecast marketer

## Fixed setup

- Seed: 42 (recorded; no run executed)
- Ruleset: `realism_v1` (sole ruleset)
- Opening scenario: default single-mode run (1 m zones/grid, individual livestock detail, standard difficulty)
- Horizon: 365 days
- Runtime: **not re-probed**

## What was verified (source-verified)

| Query | Result |
| --- | --- |
| `read marketing-plan.ts` | submission validation `:331-421`, price resolver `:126-151`, calibration `:465-640`, plan record `:197-231`, evaluation `:256-328`, limit 41 |
| `read info-economy.ts:1060-1370` | plan tools, submit_forecast, calibration, retention slices |
| `grep forecastSubmissions/state.forecasts` | observation and calibration only; `validity/persona-lanes.ts:108` proxy lane |
| `read invariants-sensing-marketing-water.ts:64, 310-355` | `MAX_ROUND5_ENTRIES = 400`, `assertForecasts` unique-id and bound checks |
| `grep assertStateInvariants` | `invariants.ts:204` → `tick.ts:110-118`, default `validate ?? true` |
| `read info-network.ts:445-514` | advice observation, conflict discount, quality multiplier |
| `read info-advice.ts:440-560` | crop-scoped price topic, cost/hours gates, duplicate key |
| `read info-sensors.ts:101-202` | published noise, duplicate check, multiplier dedupe |
| `read info-subscriptions.ts:142-173` | prune, has-active, noise multiplier |
| `read market-rhythm.ts:182-330` | opt-in enable, Night report pass, close recording, cash bid, weight advice |
| `read markets.ts:79-98` | `recordMarketClose` history bound |
| `read finance-credit`/`finance` note: not part of this prompt | - |

## What was not verified

- Registry/schema/dispatcher parity for the market, advice and forecast tools.
- Exact sale-outlet settlement lines (spot, contracts, delivery) beyond their owners.
- Any 365-day run, report-day lane, or accurate/inaccurate/no-information comparison (PFM-08).

## Environment limitations

- None encountered (no mount EIO on any path read).

## Evidence summary

- 1 Critical (PFM-01), 0 High, 1 Medium (PFM-02), 3 Low (PFM-03, PFM-04, PFM-05).
- Overall verdict: **Partially functional**.
- Economic result: **not verifiable** without an authorized fixed-seed run.
