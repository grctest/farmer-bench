# Regulator stage 3: standing and effect

| Gate | Detail | Evidence | Class |
| --- | --- | --- | --- |
| Published score baseline | `DEFAULT_REPUTATION_SCORE = 50` | `src/farmbench/engine/reputation.ts:71` | source-verified |
| Banding | `reputationBand` (trusted>=85, good>=65, neutral>=35, watch>=15, else blacklisted) | `src/farmbench/engine/reputation.ts:99` | source-verified |
| Price multiplier | `reputationPriceMultiplier` = `0.95 + score/1000` | `src/farmbench/engine/reputation.ts:109` | source-verified |
| Terms multiplier | `reputationTermsMultiplier` = `0.9 + score/500` | `src/farmbench/engine/reputation.ts:115` | source-verified |
| Writer | `adjustReputation` bounded, state-backed | `src/farmbench/engine/reputation.ts:205` | source-verified |
| Economic consumer | `regulatorComplianceFactor` = `1 + (price-1)*0.25` | `src/farmbench/engine/buyer-standing.ts:82` | source-verified |
| Applied to buyer price/terms | multiplied into `getBuyerStanding` price and terms | `src/farmbench/engine/buyer-standing.ts:130` | source-verified |

## Trace

- Public tool/action: no direct tool; standing is read via `get_reputation` (`src/farmbench/tools/registry/community.ts:406`) and written by `file_report` / Night inspection.
- Registration/availability: `get_reputation` phase `*`; compliance tools phase `M/A/E`.
- Handler: `adjustReputation` / `recordViolationReputation`.
- Engine mutation: replaces the `regulator` record in `state.reputation.counterparties`.
- Scheduler/Night caller: `inspectionLotteryNight` (`src/farmbench/engine/finance/compliance-night.ts:119`) and `sweepComplianceFilings` (`src/farmbench/engine/compliance.ts:444`).
- Persisted state/invariants: `assertReputation` (`src/farmbench/engine/state/invariants-community.ts:196`).
- Observation/alert: `regulatorStandingView` published in the observation tail (`src/farmbench/engine/observe-views.ts:4121`).
- Ledger/NAV settlement: reputation is explicitly not valued into NAV (`src/farmbench/engine/reputation.ts:7`); the fine cash postings are separate (`src/farmbench/engine/finance/compliance-night.ts:68`).
- Evidence class: source-verified.

The score is always read from persisted state; no tool argument can supply a score, band or multiplier. Verdict: **fully functional** for the technical effect gate. The effect size is bounded (regulator term factor only ±1.25% of a ±5% price multiplier), so economic materiality is small but real.
