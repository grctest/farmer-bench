# Gate 9 - Settled and durable

**Verdict: PARTIAL**

- Evidence class: source-verified.
- Ledger/NAV: `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#assertLedgerBalanced`; `src/farmbench/engine/scoring.ts#computeNav`, `#environmentalQualityBreakdown`, `#forcedLiquidationNav`; `src/farmbench/engine/facade.ts#stateHash`.
- Once-only: `src/farmbench/engine/insurance-engine.ts#preventedPlantingPaidKey`; `src/farmbench/engine/finance.ts#customWorkCompletionKey`, `#isCustomWorkSettled`; `src/farmbench/engine/elevator.ts#applyReputationTermsToSettlement` (single price authority on the ticket path).
- **Gap F-11-01 (High, repeat)**: recovery clears a food-safety flag without a cost or evidence posting, so the settlement of that recovery is incomplete by construction.
- Residue NAV is capped and applied once (committed-artifact, `lat.md/scoring.md`).
- No double recovery was found in the sampled once-keyed paths.
