# Gate 5 - Persistent

**Verdict: PARTIAL**

- Evidence class: source-verified.
- Durable: `HerdState.disease` (pathogen, daysRemaining, quarantined, controlZoneMiles, standstillRadiusMiles), `quarantineUntilDay`, `treatments` (startedTick/withdrawalTicks), `HealthEpisodeState` absolute ordinals, `programsState.applications` evasion-fine markers, honey `lotHoldUntilTick`.
- Snapshot/replay: `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`/`#parseSnapshotRow`; state hash `src/farmbench/engine/facade.ts#stateHash`.
- **Gap F-04-02 (Medium, repeat)**: episode `herdId` is stale after replacement.
- **Gap F-04-01 (High)**: a persisted residue-violation flag can be cleared without persisted evidence (see findings); clearance by attestation is not durable truth.
- Withdrawal itself is durable and carries even through replacement (committed-artifact fix in `CHANGELOG.md`).
