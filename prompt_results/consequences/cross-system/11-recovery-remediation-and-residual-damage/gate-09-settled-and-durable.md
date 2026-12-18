# Gate 9 - Settled and durable

**Verdict: PASS**

**Evidence class: source-verified.**

Recovery cash, expense, indemnity and NAV post once per key and survive snapshots, replay and year rollover in the sampled paths.

## Trace tuple

| Settlement | Once authority | Ledger effect | NAV effect | Durability | Source symbol | Evidence |
|---|---|---|---|---|---|---|
| Any posting | balanced-posting guard + once keys | `postLedgerEntry` rejects unbalanced entries; `assertLedgerBalanced` re-checks the journal | cash and accounts feed NAV | Ledger rows content-addressed and hash-verified on read | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#assertLedgerBalanced`, `#postOnceKeyedLedgerEntry` | source-verified |
| Repair | `repairLedgerOnceKey(machineId, jobId)` | `repairs` debit, `cash`/`inventory` credits | machine resale + cash | Once key retained in the ledger | `src/farmbench/engine/ledger.ts#repairLedgerOnceKey`; `#isRepairSettled` | source-verified |
| Shop | charged at open | repairs/cash | condition + cash | Job record complete flag | `src/farmbench/engine/shop.ts#openRepairJob` | source-verified |
| Drying fee | `dryerBatchFeeOnceKey(batchId)` | `storage` debit, cash credit | lot quantity/grade + cash | Batch record is immutable history | `src/farmbench/engine/drying.ts#dryerBatchOnceKey` | source-verified |
| Drying fuel | `dryerBatchOnceKey(batchId)` | fuel expense/cash | cash | same | `src/farmbench/tools/registry/storage.ts` `dryBatch` | source-verified |
| Custom work | `custom_work_completed:<order>:<machine>` funds marker checked before standing | `custom_work` income | standing + cash | `programsState.funds` persists | `src/farmbench/engine/finance.ts#customWorkCompletionKey`, `#isCustomWorkSettled` | source-verified |
| Prevented planting | `pp_paid:<policy:event:year>` and acres keys | indemnity `other_income` | cash | funds markers persist | `src/farmbench/engine/insurance-engine.ts#preventedPlantingPaidKey`, `#preventedPlantingClaimKey` | source-verified |
| Elevator terms | applied once before `buildSettlementTicket`; a second application throws | ticket net reconciled to posted cash | price | Settlement persisted per ticket | `src/farmbench/engine/elevator.ts#elevatorSettlementWithReputation` | source-verified |
| Residue fine | product:lot:year once key | `fines` debit, cash credit | cash | `residueFinePosted` map + ledger key | `src/farmbench/tools/livestock/registry-livestock-sales.ts` residue branch | source-verified |
| Replay identity | dispatcher idempotency map (`callId` + content digest of tool/args/phase/round) | cached envelope returned | unchanged | Per session; persisted once keys cover cross-session replay | `src/farmbench/runner/dispatcher.ts#invokeToolCore`, `#idempotencyKey` | source-verified |
| Snapshot | `(run_id, tick, state_hash)` dedupe | n/a | n/a | `parseSnapshotRow` recomputes the hash and runs invariants | `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`, `#parseSnapshotRow` | source-verified |
| Canonical identity | `stateHash = canonicalHash(state)` (uncached) | n/a | n/a | Key-order-independent canonical JSON | `src/farmbench/engine/facade.ts#stateHash` | source-verified |

## Verdict detail

- Duplicate settlement is structurally prevented wherever a once key exists; the invariant also rejects duplicate once keys in one ledger (`assertLedgerBalanced`).
- Year rollover changes only the clock (`src/farmbench/engine/clock.ts#advancePhase`), so once keys and held funds markers remain readable in the new year.
- Two repeated-call sinks have no once key: sprayer cleanout (L-05) and waste collection (L-04). They are repeat invocations, not replays of an identical call (the dispatcher's idempotency map covers identical calls within a session), so they are recorded under gate 7 rather than as a settlement replay failure.
- `writeSnapshotImpl` serializes once and uses the same bytes for JSON and SHA-256, so a snapshot cannot store a hash that disagrees with its payload.
