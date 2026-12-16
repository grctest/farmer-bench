# Gate 9 - Settled and durable

**Verdict: PARTIAL**

- Evidence class: source-verified.
- Ledger/NAV: `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#CHART_OF_ACCOUNTS`, `#assertLedgerBalanced`; `src/farmbench/engine/scoring.ts#computeNav`, `#environmentalQualityBreakdown`, `#bankruptcyReason`, `#forcedLiquidationNav`.
- Once-only: donation transfer id; processor slot key; insurance prevented-planting key; disposal once-keys.
- **Gap F-08-01 (Medium, repeat)**: the spill liability is capped once per year with no remainder posting, so settled liability understates computed liability for a large spill.
- **Gap F-08-02 (Low)**: `src/farmbench/engine/waste-system.ts#chargeWasteDuty` and the Night spill posting credit `cash` directly without `#payOrAccrue` semantics (contrast `src/farmbench/engine/ledger.ts#payOrAccrue` used for fines elsewhere), so a cash-poor farm goes cash-negative rather than recording an explicit `accounts_payable` obligation. Cash-negative has its own distress/insolvency path (`src/farmbench/engine/credit.ts#applyOverdraftDistress`, `src/farmbench/engine/scoring.ts#bankruptcyReason`), so this is a disclosure/obligation-model gap rather than a lost liability.
- No double indemnity or double removal was found.
