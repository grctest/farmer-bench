# Stage 4 — Condition and mortality

Verdict: **fully functional**
Evidence: source-verified.

## Question
After hazard exposure, do reserve quality, condition drift and daily mortality persist across ticks and stay observable before irreversible head loss?

## Trace

| Element | Value |
|---|---|
| Engine | `src/farmbench/engine/livestock-reserves.ts#reserveQualityReport` (295), `#conditionDrift` (136: +0.02/day minus up to 0.35 water, 0.25 feed, 0.2 disease), `#dailyMortality` (194: 0.0002 base plus cause rates)
| Tick | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` → `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` (366) for integer head loss and debt
| Observation | reserve days/quality alerts and condition trend before death
| Persisted state | health, condition, reserves, head, value
| Ledger/NAV | mortality write-off once
| Invariant | `assertLivestock`
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled pass; Repeatable pass.
