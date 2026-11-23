# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year show committed rows immutable, or is post-commit mutation silently accepted or only logged?

## Observed 365-day evidence (all `--seed 1`)

| Observable | Value | Probe |
|---|---|---|
| Clock after 1460 `endPhase` | year 1, day 1, morning, ticks 1460 | `full-year-v2.ts: finalClock` |
| Postings in state / committed rows | 393 / 393 | `postingsInState`, `dbPostingRows` |
| Events in state / committed rows | 3 / 3 | `eventIds`, `dbEventRows` |
| Event ids | `EV-0-22-night-forage_failure`, `EV-0-201-night-breakdown`, `EV-0-226-night-theft` | `full-year-v2.ts` |
| Retained frames, all hashes valid | 8 / `framesHashConsistent:true` | `full-year-v2.ts`, `replay-check.ts` |
| Terminal reload | tick 1460, 393 postings, 3 events | `replay-check.ts` |
| Mutation tools attempted | 5/5 `UNKNOWN_TOOL` | `full-year.ts: mutationAttempts` |
| In-place posting/event edit after commit | accepted silently (`threw:null`) | `guard.ts`, `events-guard.ts` |
| Direct ledger/event DB row tamper | no read throws | `persistence.ts`, `events-guard.ts` |
| Snapshot `state_json` tamper | `PersistedDataError/STATE_HASH_MISMATCH` | `persistence.ts` |
| Environment smoke | 4 phases, hash `e4f7b0d0…35b58e8a` | `bun run farmbench smoke --seed 1` |

## What works

- The season is real and the commit volume is substantial: 1460 phase ticks produce 393 balanced double-entry postings and 3 seeded events, all persisted 1:1 into `ledger` and `events` rows. This is genuine settlement, not a notice-only record (`ledger.ts#postLedgerEntry:127-180`, `events.ts:210`).
- `buildObservation` is populated through the year (31 keys; `get_observation` returns `ok:true`), so the agent can act and observe current-day settlement through the dispatcher.
- Snapshot integrity is enforced and fail-closed on every one of the retained frames; replay reproduces the original `state_json` rows exactly.

## What is broken or missing for an AI agent

- **Immutability is advisory at the storage layer.** The year's observable effect is: postings append, nothing rewrites them *through tools*, but neither in-place state edits nor direct table edits are detected. The prompt's suspected seam is confirmed: post-commit mutation is silently accepted, not rejected, whenever the array length stays at or above the watermark.
- **The only enforced check is on `state_snapshot`, not the ledger/event tables.** An agent probing immutability through its own surface gets `UNKNOWN_TOOL` and no integrity feedback; an operator tampering with a row gets no error at all. Neither path produces a rejection record, a notice, or a ledger entry documenting the attempt.
- **No settlement consequence for integrity.** A tampered `ledger` row does not change NAV, does not fail `verify-run`, and does not block publication checks — there is no state transition that consumes an integrity verdict. `lat.md/provenance-integrity.md#Snapshot integrity` describes a guarantee that is only partially implemented.
- **Adjacent scope note:** profitability and fixed-cost calibration remain external-data gaps per `lat.md/agent-readiness.md`, but they are outside this lens; the only settlement question here is whether committed rows can change, and the answer is "yes, silently, outside the tool surface."

## Fix

1. Make committed-row integrity a first-class invariant: per-row hashes, full verification on commit and read, fail-closed `PersistedDataError`, and inclusion in `verify-run` (findings F1/F2/F6).
2. Give the agent an observable loop: `get_snapshot_integrity` tool plus a `COMMITTED_ROW_IMMUTABLE` result code and a high-severity notice on any tamper attempt, so a probe produces a documented, auditable result rather than silence.
3. Emit an immutable audit entry to a separate append-only integrity log whenever a rewrite is attempted, and bind that log into the run archive root so `verify-run` and publication gates can see it.
4. Update `lat.md/persistence-formats.md#Snapshot storage module` and `lat.md/provenance-integrity.md#Snapshot integrity` to state exactly which tables are hashed and verified, so the published guarantee matches implementation.

## Evidence citations

`src/farmbench/engine/ledger.ts#postLedgerEntry:127-180`; `src/farmbench/engine/events.ts:210`; `src/farmbench/engine/observe.ts#buildObservation:667`; `src/farmbench/persistence/snapshot-storage.ts#persistLedgerAndEvents:134-198`, `#parseSnapshotRow:242-258`; `src/farmbench/persistence/run-store.ts#readRun:352-385`; `src/farmbench/cli/commands/verify-run.ts#runVerifyRun:9-64`; probes `orientation.ts`, `persistence.ts`, `guard.ts`, `events-guard.ts`, `full-year.ts`, `full-year-v2.ts`, `replay-check.ts`.
