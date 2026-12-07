# Stage 3: Standing and effect

**Verdict: PASS.** Persisted processor standing changes both the payout and the settlement terms through the published multipliers.

Evidence setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Default score 50 | PASS | `DEFAULT_REPUTATION_SCORE = 50` (`src/farmbench/engine/reputation.ts:71`) |
| Band | PASS | `reputationBand` (`:99-106`) |
| Price multiplier applied | PASS | `welfareAdjustedPayoutCents * processorStanding.priceMultiplier` (`src/farmbench/tools/registry/markets.ts:1712-1719`) |
| Terms multiplier applied | PASS | `processorSettlementLagDays = max(1, round(14 / termsMultiplier))` (`:1323-1326`) |
| Read from persisted state | PASS | `getBuyerStanding(state, processorStandingKey)` (`:1312-1315`; `src/farmbench/engine/buyer-standing.ts:100-145`) |
| Caller cannot supply score | PASS | no score/band/multiplier input; caller `grade`/weight args ignored (`src/farmbench/tools/registry/markets.ts:1612-1622`) |
| Regulator standing folded in | PASS | `regulatorComplianceFactor` (`src/farmbench/engine/buyer-standing.ts:82-91`, `:119-135`) |

## Trace

- Public tool/action: `send_to_processing`.
- Handler: standing read (`src/farmbench/tools/registry/markets.ts:1312-1326`); payout (`:1712-1719`).
- Engine mutation: `recordWelfareReputation` after settlement (`:1789-1798`).
- Persisted state: reputation record.
- Observation: buyer terms (`src/farmbench/engine/observe-views.ts:1491-1511`).
- Ledger / NAV: receivable posted at the settled payout (`src/farmbench/tools/registry/markets.ts:1769-1788`).
