# Gate 5 - Persistent

**Verdict: PARTIAL**

- Evidence class: source-verified.
- Absolute ordinals are used across the year line: `src/farmbench/engine/scheduler/carry-over.ts#pausedDays` uses `src/farmbench/core/calendar.ts#absoluteRunDay`; `src/farmbench/engine/livestock-movements.ts#activeMaterialVectorEpisode` compares `startedYearIndex * 365 + startedDay`; insurance invariants compare `claimYearIndex`/`settledYear` to the clock.
- Idempotency stamps persist: `src/farmbench/engine/state/field-state.ts#FieldState.serviceCreditPostedYearIndex`; `src/farmbench/engine/state/storage-state.ts#InventoryLotState.heatDamageApplied`; `src/farmbench/engine/state/record-state.ts#NoticeState.yearIndex`.
- Snapshot durability: `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` deduplicates `(run_id, tick, state_hash)` and `#parseSnapshotRow` re-verifies the digest and invariants on read.
- **Gap F-01-01 (Medium, repeat)**: deep compaction persists at 100% across the boundary while the disclosure says 90%/year; the field does survive, but the documented decay is not settled.
- **Gap F-01-04 (High)**: a persisted honey residue violation can be cleared by the caller boolean `verified: true` through the public `clear_honey_residue` tool (`src/farmbench/tools/registry/food-safety-residue-lab.ts#clearHoneyResidue` -> `src/farmbench/engine/food-safety.ts#clearApiaryResidueViolation`). The persisted flag is therefore clearable by attestation, not by a persisted re-sample result. (The withdrawal clock is still enforced separately by `#apiarySaleBlocked`.)

No sampled field was found to reset merely because the clock wrapped.
