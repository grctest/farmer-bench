# Stage 8: Profit, invariants and repeatability

**Verdict: PARTIAL.** Standing persists, the receivable posts once, and the payout is reproducible from source; a second season and 365-day terminal state were not probed.

Evidence setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Receivable posts once | PASS | one scheduled `processing` item and one ledger posting per delivery (`src/farmbench/tools/registry/markets.ts:1757-1788`) |
| Cash mirror consistent | PASS | `finance.cashCents` recomputed from the ledger (`:1806-1809`) |
| Standing persists | PASS | `FarmState.reputation` |
| Invariants | PASS | `src/farmbench/engine/state/invariants-community.ts:197-198` |
| Second season | NOT VERIFIED | not run | — |
| 365-day terminal state | NOT VERIFIED | not run | — |
| Economic result | NOT ESTABLISHED | standing band ±5% price; terms scale lag (`src/farmbench/engine/reputation.ts:109-117`) | source-verified |

## Trace

- Public tool: `send_to_processing`.
- Handler: payout and ledger (`src/farmbench/tools/registry/markets.ts:1712-1788`).
- Engine mutation: herd removal + standing.
- Scheduler / Night caller: pickup-day collection (`:1757-1768`).
- Persisted state / invariants: scheduled item, slot ledger, reputation.
- Observation / alert: buyer terms.
- Ledger / NAV settlement: `receivables` debit / `livestock_sales` credit (`:1769-1788`).

## Note

Reproducible arithmetic: processor at 60 has `priceMultiplier = 1.01` and `termsMultiplier = 1.02`, so the 14-day lag becomes 14 days (rounded) and the payout is 1% above neutral. At 40, the multipliers are 0.99 and 0.98, so the lag becomes 14 days and the payout is 1% below.
