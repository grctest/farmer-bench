# Stage 4: Condition and mortality — feed-hazard auditor farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are **historical/committed-artifact** leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain, or live provider was run — runtime behavior is **not re-probed**. Design context: 365-day horizon, four phases; no run seed/ruleset/opening scenario is claimed as evidence.

## Verdict
Technical support: **Partially functional** — reserve quality, condition drift and mortality helpers are live, and hazard penalties feed them; observability exists before irreversible loss through alerts.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Reserve quality report live | `reserveQualityReport` `engine/livestock-reserves.ts:295`, called from `livestock-ration.ts:1337`, `observe-alerts.ts:2117`, `registry-livestock-depth.ts:205` | source-verified | pass |
| Condition drift live | `conditionDrift` `livestock-reserves.ts:136`, called `livestock.ts:294` | source-verified | pass |
| Daily mortality live | `dailyMortality` `livestock-reserves.ts` imported by `livestock.ts:30`, used with `conditionDrift`; rate constants `calibrated-livestock.ts:112` | source-verified | pass |
| Hazard mortality term | `hazardMortality=(1-factor)*0.02` `livestock-tick.ts:1103` → tick sufficiency `:1142+` | source-verified | pass |
| Observable before head loss | `reserveQualityReport` in `observe-alerts.ts:2117`; `get_welfare_report`/`get_herd_status` | source-verified | pass |
| Persistence across ticks | herd state fields persisted each tick via `advanceHerdForTick` | source-verified | pass |

## Complete trace
- **Public tools**: `get_herd_status`, `get_welfare_report`, `get_observation`, `manage_livestock action=inspect`.
- **Engine**: tick sufficiency consumes hazard penalty and mortality uplift; condition/mortality from reserves helpers.
- **Invariants**: health/head clamps in tick; `assertStateInvariants` in `engine/state/invariants.ts`.
- **Ledger/NAV**: mortality reduces head → herd valuation in `scoreFarmRun`.
