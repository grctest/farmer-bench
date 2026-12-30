# 2. Atomic undo

## Purpose

A failed batch must roll back state, ledger, transcript and idempotency keys together, including grid-map seams.

## Doc baseline

- `lat.md/runner-internals.md#Runner internals#Session snapshots and perturbation` (line 43): `snapshotSessionMutable` and `restoreSessionMutable` "implement transactional batches". Line 45 says a failed batch must roll back the captured seams and clear the roll-up cache.
- `lat.md/tools.md#Dispatcher sessions` (lines 21 and 23) contradicts it: `invokeBatch` "runs every call in a round independently in order ... without a batch-level rollback" and "There is no batch-level rollback path: `restoreSessionMutable` exists but is unused by the dispatcher."
- `lat.md/invariants.md#Invariants#Invariant hub`: `assertStateInvariants` is the fail-fast structural gate, and `lat.md/simulation.md#Simulation core#Tick ordering` says `runTick` advances the clock, runs systems and then checks invariants.

## Source check

- `src/farmbench/runner/dispatcher.ts#invokeBatch` (line 1806) calls `snapshotSessionMutable(session)` at line 1849. It uses that snapshot only to compute `preCached`, `snapshotPhaseFor`, `maxRoundsForPhase` and the pre-batch idempotency keys.
- `restoreSessionMutable` is imported and re-exported at `src/farmbench/runner/dispatcher.ts:108`, but it has **zero production call sites** (`rg -n restoreSessionMutable src/` finds only the import/export in dispatcher and its definition in `session-snapshot.ts`).
- The comment at `src/farmbench/runner/dispatcher.ts:1859` says: "Calls apply independently in order: an earlier reservation is visible to later calls, and one rejection never discards the others' effects."
- `tests/unit/runner/invoke-batch-independence.test.ts` explicitly asserts "no rollback of the successful call" (`a rejected call does not discard the batch successes`), so the current tests encode the non-transactional contract.

## Observed state after a rejected batch

Case A (`order_input` succeeds, `plant_field` rejects `UNKNOWN_FIELD`):

| Seam | Pre-batch | Post-batch | Rolled back? |
|---|---|---|---|
| State hash (`canonicalHash`) | `05f4e207cc50c37c…` | `5c44b542451ec0af…` | No |
| `finance.cashCents` | 10,000,000 | 9,995,545 | No |
| `ledger.postings.length` | 1 | 2 | No |
| `scheduled.length` | 0 | 1 | No |
| `notices.length` | 0 | 1 | No |
| `transcript.length` | 0 | 2 | No |
| `idempotency.size` | 0 | 4 | No |

Case B (`borrow_operating_line` succeeds, `harvest_field` rejects `FROST_RISK`):

| Seam | Pre-batch | Post-batch |
|---|---|---|
| State hash | `05f4e207cc50c37c…` | `0262d32045640d45…` |
| `finance.cashCents` | 10,000,000 | 10,100,000 |
| `finance.debtCents` | 0 | 100,000 |
| `ledger.postings.length` | 1 | 2 |
| `transcript.length` | 0 | 2 |
| `idempotency.size` | 0 | 4 |

Case G (`sell_machine` succeeds, `harvest_field` rejects `FROST_RISK`): state hash changed, cash and NAV moved, ledger postings 1 → 2, transcript 0 → 2, idempotency 0 → 4.

## Evidence that the snapshot seam itself is complete

Manual calls to the exported helpers prove the missing piece is wiring, not capture:

- **Case E** — take `snapshotSessionMutable` before a successful `borrow_operating_line`, then call `restoreSessionMutable`: every tracked metric (`cashCents`, `debtCents`, `ledger.postings`, `transcript`, `idempotency`, `stateHash`, `navTotalCents`) returned exactly to the pre-snapshot values (`restoredExactly: true`).
- **Case F** — with an open `RunStore`, four phase commits advanced day logs 0 → 8 and snapshots 1 → 9; `restoreSessionMutable` truncated back to 0 and 1 (`restoredToCheckpoint: true`).
- **Case H** — with `rulesetId: 'realism_v1'` and the 1 m grid enabled, a phase tick populated `gridWorld.store` (`1::F-001`). After mutating `layers.nitrogenKgHa[0]` to 12345 and `thermalUnweighted[0]` to 54321, `restoreSessionMutable` restored 98.53699493408203 and 1, restored `dirtyCount` 0 → 52, and cleared the roll-up cache (`gridReverted: true`).
- **Case I** — manual restore after the NAV-changing failed batch (`sell_machine` + rejected `harvest_field`) returned NAV and the state hash exactly to the pre-batch values (`restoredExactly: true`).

## Invariant hub and next tick

On the half-settled post-batch state, `assertStateInvariants(state)` returned `{ ok: true }` (Case A and Case B), and a following `runTick(state, [], {}, undefined, { validate: true })` advanced to tick 1 / afternoon / `day: 1` with `{ ok: true, tick: 1, phase: 'afternoon' }`. The ledger remains balanced per posting (`assertLedgerBalanced`), but this only proves each individual posting is internally balanced; neither the invariant hub nor the next tick detects that the batch was only half committed.

## Verdict

**Fail — atomic undo is absent.** The docs in `lat.md/runner-internals.md` promise transactional batches, while the dispatcher implements per-call atomicity only. The compensating-undo seam is complete and tested by manual calls, but `invokeBatch` never invokes it.

## Evidence class

`doc-verified`, `source-verified`, `runtime-probed`.
