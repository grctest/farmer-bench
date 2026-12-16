# Gate 9 - Settled and durable

**Verdict: PARTIAL**

- Evidence class: source-verified.
- Ledger and NAV: `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents`, `#assertLedgerBalanced`; `src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun`, `#bankruptcyReason`; `src/farmbench/engine/finance-system.ts#createFinanceSystem`.
- Once-only: evasion fine (`src/farmbench/engine/livestock-sale-gate.ts#postEvasionFine`), drying batch (`src/farmbench/engine/drying.ts#dryerBatchOnceKey`), reputation per ticket (`src/farmbench/engine/elevator.ts#applyReputationTermsToSettlement`, committed-artifact).
- **Gap F-03-01 (Medium, repeat)**: if the replacement herd escapes the episode, the quarantine settlement (mortality, hold, refusal) never occurs for that herd; the chain is silently cut rather than settled.
- No double posting was found in the sampled settlement paths.
