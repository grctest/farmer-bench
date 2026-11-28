# Stage 6 — Cost settlement

The covered visit fee is waived and the uncovered fee is a real cash debit. **Works.** [runtime-probed] [source-verified]

- Probe: `advisedVisitCostCents('market_analyst', 50000, undefined, day10) = 50000`; with `market_news` active `= 0`. [runtime-probed]
- `get_advice` charges the resolved cost via `postLedgerEntry` (`professional_fees` debit / `cash` credit) and recomputes `finance.cashCents` (`info-advice.ts:361-366,512-555`); `subscribe` itself debits the prepaid fee via `payCash` (`info-economy.ts:474-478`, `info-common.ts:55-81`).
- Fee waiver is state-derived (`advisedVisitCostCents` checks coveredSourceIds), never a caller boolean. [source-verified]
