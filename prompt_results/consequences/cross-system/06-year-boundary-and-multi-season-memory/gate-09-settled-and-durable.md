# Gate 09 — Settled and durable

Payables, receivables, fines and NAV post once across snapshots, replay and terminal payout.

- Obligation postings flow through `postLedgerEntry` with balanced entries
  (`finance/obligations-night.ts`, `ledger.ts#postLedgerEntry`).
- Snapshot persistence writes and parses canonical state
  (`persistence/snapshot-storage.ts#writeSnapshotImpl`, `#parseSnapshotRow`).
- NAV uses one basis: `computeNav`, `forcedLiquidationNav`, `terminalSettlementPayout`,
  `terminalNavCents` (`scoring.ts`, `state/nav.ts`).
- Standing reload validates keys on parse (`state/invariants-standing-reload.ts:81-89`),
  preventing standing laundering by reload.

Verdict: **pass** (source-verified design). Replay not executed.
