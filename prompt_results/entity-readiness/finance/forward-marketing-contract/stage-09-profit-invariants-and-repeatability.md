# Stage 09 — Profit, invariants and repeatability

**Verdict: Partial — technical wiring source-verified; economics not verifiable.**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| Cash/receivables post once | `engine/ledger.ts#postLedgerEntry`, `assertLedgerBalanced`; `marketing-contracts.ts#settleDueCollections` | Balanced postings; settled/status stamps guard repeats | S/CA |
| NAV includes receivables and deferred clawback | `scoring.ts#computeDetailedNav` `receivables` (`585,617`), `#deferredSaleClawbackCents` (CA `scoring.md`) | Deferred receivables discounted at terminal; no double count | S/CA |
| Tick/year boundary survival | `tick.ts#runTick`, `state/invariants.ts#assertStateInvariants:175`, `scoring.ts#scoreFarmRun` | Contract state persists; invariants validate statuses each tick | S |
| Second season / standing persists | `reputation.ts#adjustReputation` persisted record | Default count and score survive year boundary | S |
| Profitability | none computed for this instrument | No fixed-seed contract season was run; no generic profitability claim | S |

## Complete trace

- **Public tool → handler → engine**: stages 01–08; settlement via `marketing-contracts.ts`.
- **Scheduler / Night**: `market-system.ts`/`finance-system.ts` Night passes; `applyDeliveryWindowMisses` (`market-system.ts:721`).
- **Observation / alerts**: `get_contract_terms`, `get_contract_settlement`, `get_upcoming_obligations`.
- **Technical support verdict**: **Partially functional** (FWD-01/02/03).
- **Economic viability verdict**: **Not verifiable (source-only)**.
- **Evidence class**: S/CA; R none.
