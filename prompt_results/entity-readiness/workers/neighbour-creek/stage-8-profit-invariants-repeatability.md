# Stage 8: Profit, invariants and repeatability

**Verdict: PARTIAL.** Standing and its NAV effect persist across ticks and years, and the maths is reproducible by hand, but a second-season proof and a 365-day terminal-state run were not probed, and the creek's economic channels are thin.

Evidence setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| NAV includes neighbour standing | PASS | `standingCents += (pricedStanding - 50) * 400` (`src/farmbench/engine/scoring.ts:424-447`, constants `:258-260`) | source-verified |
| Donated standing neutralized | PASS | donated points subtracted above neutral (`src/farmbench/engine/scoring.ts:432-446`) | source-verified |
| Standing persists across tick | PASS | stored on `FarmState.neighbours`; no reset path found | source-verified |
| Invariants validate standing | PASS | `assertStateInvariants` validates community/reputation structure (`src/farmbench/engine/state/invariants-community.ts:197-198`) | source-verified |
| Second season works | NOT VERIFIED | not run | — |
| 365-day terminal state | NOT VERIFIED | not run | — |
| Economic viability of the entity | NOT ESTABLISHED | price band 0.95–1.05 (`src/farmbench/engine/community.ts:142-144`); creek ineligible for donation/trade | source-verified |

## Trace

- Public tools: all community tools; scoring runs in `scoreFarmRun`.
- Handler: `scoreFarmRun` (`src/farmbench/engine/scoring.ts`, standing block at 424-454).
- Engine mutation: standing changes only through the tools/Night paths in stages 2/5.
- Scheduler / Night caller: `communityComplaintsNight` (`src/farmbench/engine/finance/lifecycle-night.ts:20-32`).
- Persisted state / invariants: `neighbours`, `reputation`, `extendedSystems.foodBank`.
- Observation / alert: stages 6.
- Ledger / NAV settlement: one NAV term of 400 cents per standing point away from 50.

## Note

The reproducible arithmetic: a creek at standing 62 adds 4,800 cents to NAV relative to neutral; at 38 subtracts 4,800. One complaint of magnitude 1 is at least 1 point (up to ~18 at maximum magnitude), so a few complaints move NAV by a few thousand cents. This does not establish profitability of any strategy.
