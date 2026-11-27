# Stage 09 — Profit, invariants and repeatability

**Verdict: Partial — technical wiring source-verified; economics not verifiable.**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| Ledger post once for pledge/release/sale | `engine/ledger.ts#postLedgerEntry`, `assertLedgerBalanced`; `finance-credit.ts` | Pledge itself posts no cash; payoff/release mark state only; sale posts once after guard | S/CA |
| NAV treatment | `scoring.ts#computeDetailedNav`, `scoring.md` LC-16 | Scoring is lien-agnostic by design; liens change recovery priority in `fsa.ts#insolvencyRecovery` | CA |
| Tick / year boundary survival | `tick.ts#runTick`, `state/invariants.ts#assertStateInvariants:175`, `scoring.ts#scoreFarmRun` | Application markers and reputation persist across tick/year; invariants validate | S |
| Repeatability | `pledge_collateral` idempotent marker (`finance-credit.ts:707`), `release_lien` payoff gate | Second pledge is a no-op; second release returns `NOT_PLEDGED` | S |
| Profitability | none computed for this instrument | No fixed-seed season; loan economics are not isolated by seed | S |

## Complete trace

- **Public tool → handler → engine**: stages 01–08.
- **Night caller**: `finance-system.ts#createFinanceSystem` lending tail.
- **Observation / alerts**: `get_lender_status`, `get_upcoming_obligations`.
- **Technical support verdict**: **Partially functional** (LIEN-01/02).
- **Economic viability verdict**: **Not verifiable (source-only)**.
- **Evidence class**: S/CA; R none.
