# Path 3: no history rewrite

Objective 4 - earlier snapshots, notices and ledger lines remain byte-identical
after the late filing.

## Intended behaviour

`lat.md/provenance-integrity.md`: hashes bind state and evidence, and readers
re-derive rather than trust. `lat.md/persistence.md`: snapshots are
content-hashed and immutably retained, and ledger/event rows are
content-addressed and deliberately retained. `lat.md/finance.md` (Ledger):
postings append to an immutable journal.

## Source evidence

- Snapshots are append-only rows keyed by `(run_id, tick, state_hash)` with a
  read-time hash check: `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl:62-107`,
  `#parseSnapshotRow:328-350`.
- The ledger journal is immutable and its sequence only moves forward:
  `src/farmbench/engine/ledger.ts#postLedgerEntry:146-256` (next sequence
  192-247), enforced by `src/farmbench/engine/state/invariants.ts:1163`
  ("ledger next posting sequence must advance beyond its journal").
- Ledger/event rows are content-addressed with `ON CONFLICT DO NOTHING` and a
  payload-equality guard: `snapshot-storage.ts#persistLedgerAndEvents:142-230`.
- The filing is part of `extendedSystems.aidFilings` in current state
  (`engine/disaster-aid.ts:90-114`); a re-file replaces the entry in the
  *current* state only - already-written snapshots are separate rows and are
  never updated.
- Notices are appended (`...state.notices, {...}`), e.g. the grant receipt
  notice in `engine/finance/transfers-night.ts:302-315`.

## Assessment

**Pass.** A late filing mutates the current `FarmState` (the filing entry and,
on claim, an appended ledger posting plus a scheduled item); it cannot rewrite
an earlier snapshot, notice or posting. The only "rewrite" is the filing entry
itself being replaced in current state (see [02-late-and-refiling.md](02-late-and-refiling.md),
LOW-1), which is a state mutation, not a history edit.

Runtime not re-probed.
