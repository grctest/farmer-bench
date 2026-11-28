# Stage 5 — Timing — price-forecast marketer farmer

**Stage verdict: Partially functional.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `manage_markets action=enable` | action, opt-in flag | marketRhythmToolEntries | persists rhythm opt-in state | `advanceMarketRhythmNight` reads opt-in | report state observable | source-verified |
| Night `advanceMarketRhythmNight` / `stepMarketPrices` | engine | called from finance-system Night order | once-per-year report steps move prices via `seasonalMarketFactor` | market state persisted across ticks and years | report alerts before sale | source-verified |
| `supplyShockReadContext` | read context | supply-shocks.ts | computes input-cost multiplier only | no sale-price effect | shock severity observable | source-verified |

## Complete trace

Opt-in is state-derived and the Night caller applies report steps once per year; `seasonalMarketFactor` and competitor/supply-shock context move prices. Timing therefore works as a market mechanism, but nothing links a submitted forecast score to the decision to sell on a report day, and shocks are explicitly reported as input-cost only. PFM-09 is raised here.

## Findings raised in this stage

- **PFM-09 (Low) — shock read reports `salePriceEffect:'none'`.**
