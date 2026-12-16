# Gate 5 - Persistent

**Verdict: PASS**

- Evidence class: source-verified.
- Grade/hold/withdrawal stamps, standing, liens and receivables live in canonical state and survive snapshots/replay: `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`/`#parseSnapshotRow`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; standing round-trip pinned by `src/farmbench/engine/state/invariants-standing-reload.ts#assertStandingReloadRoundTrip` (committed-artifact).
- Withdrawal uses absolute ticks (`src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining`), so it survives the year line.
- Receivables/contracts are ledger/scheduled items (`src/farmbench/engine/marketing-contracts.ts#settleDueCollections`, `#settleDueForwardContracts`).
- No day-365 clearing of holds was found.
