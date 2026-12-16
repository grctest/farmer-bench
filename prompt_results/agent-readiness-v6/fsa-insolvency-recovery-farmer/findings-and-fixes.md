# Findings and fixes - FSA insolvency-recovery farmer

Source-only audit; no runtime probe.

## FSA-01 (Medium) - The terminal settlement is posted only by the season harness

- Claim (source-verified): `terminalSettlementPayout` (`src/farmbench/engine/scoring.ts:1691`) computes the forced-basis recovery, and `get_insolvency_status` (`src/farmbench/tools/registry/finance.ts:1770-1781`) exposes it read-only. The posting itself is `terminalSettlementPosting` (`src/farmbench/season/attempt.ts:159`), called only from the attempt loop at `src/farmbench/season/attempt.ts:582`. No tool, Night pass or tick posts it.
- Effect: an agent playing through the public tool surface can reach bankruptcy and be frozen, but cannot execute the recovery/discharge settlement; it happens only when the season harness wraps the attempt. The persona is not agent-operable end-to-end.
- Fix: expose the settlement as a terminal tool action (e.g. `get_insolvency_status action=settle`) guarded by the terminal reason and a once key, or run `terminalSettlementPosting` from the Night lending pass when `bankruptcyReason` is non-null.
- Positive regression: a bankrupt run settles once and the ledger shows the recovery/discharge entries.
- Negative regression: a solvent run refuses the action, and a second call returns the stored settlement without new postings.
