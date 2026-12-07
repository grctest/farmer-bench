# Stage 3: Standing and effect

**Verdict: PARTIAL.** Landlord standing really changes renewal terms and renegotiated rent, but the positive standing that earns the discount is not reachable within one season from the opening score.

Evidence setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Default score 50 | PASS | `DEFAULT_REPUTATION_SCORE = 50` (`src/farmbench/engine/reputation.ts:71`) |
| Band | PASS | `reputationBand` (`:99-106`) |
| Price/terms multipliers | PASS | `reputationPriceMultiplier`/`reputationTermsMultiplier` (`:109-117`) |
| `adjustReputation` used | PASS | renewal (`src/farmbench/engine/lease-engine.ts:1424-1430`), late rent (`src/farmbench/engine/finance/obligations-night.ts:363-382`), decision (`src/farmbench/engine/lease-engine.ts:1752-1754`) |
| Standing affects renewal terms | PASS | `leaseRenewalTerms(agreement, landlordScore, timely)` (`src/farmbench/engine/lease-engine.ts:696-715`, `:1420-1423`) |
| Standing affects requested discount | PASS | `discountPct = score >= 65 ? min(5,(score-60)/5) : 0` (`src/farmbench/tools/registry/community.ts:1663-1669`) |
| Positive standing reachable in 365 days | FAIL (arithmetic) | opening 50; +1 per annual renewal (`src/farmbench/engine/lease-shared.ts:52-59`; `src/farmbench/engine/lease-engine.ts:1424-1429`); +1 on accepted renegotiation (`:1752-1754`); threshold 65 (`src/farmbench/tools/registry/community.ts:1666`); late rent −4 per installment (`src/farmbench/engine/finance/obligations-night.ts:368-376`) | source-verified |
| Caller cannot forge score | PASS | handlers read `state.reputation` (`src/farmbench/tools/registry/community.ts:1663-1664`; `src/farmbench/engine/lease-engine.ts:1728-1730`) | source-verified |

## Trace

- Public tools: `negotiate_lease`, `decide_rent_renegotiation`, renewal at day 185.
- Handler: `renegotiateLeaseRent` (`src/farmbench/engine/lease-engine.ts:1731-1737`); `leaseRenewalTerms` (`:696-715`).
- Engine mutation: `adjustReputation` on the named key; annual rent update on renewal.
- Scheduler / Night caller: `renewLeasesOnNoticeDay` (`:1391-1444`); obligations Night (`src/farmbench/engine/finance/obligations-night.ts:363-382`).
- Persisted state: `state.reputation.counterparties['landlord-hansen']`, lease agreement.
- Observation: `reputation` list; lease alerts.
- Ledger / NAV: installment ledger plus NAV standing term (`src/farmbench/engine/scoring.ts:449-454`).

## Note

See LH-01 for the reachability arithmetic.
