# Findings and fixes

Ranked by severity.

**Finding counts: Critical 0, High 0, Medium 1, Low 2.**

---

## MED-1: No per-Night-pass write-ahead journal; recovery is discard-and-replay

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/persistence/run-store.ts#commitPhaseImpl:1178-1211`;
  `src/farmbench/persistence/run-store.ts#openRunStore` (`journal_mode = WAL`);
  `src/farmbench/cli/commands/replay.ts#runReplayResume`
- Why: the probe premise is that a Night pass writes a recoverable journal entry before
  mutating committed state and is replayed exactly once. In reality the Night fold is
  in-memory and pure; durability exists only at the phase-commit transaction (SQLite WAL).
  An interrupted Night pass has no intent record and is recomputed from the last
  checkpoint on resume. This is crash-consistent (no partial pass is ever visible) but it
  is not journal replay, and there is no per-pass exactly-once guarantee for external
  side effects that are not pure state folds.
- Exact fix: either (a) state explicitly in `lat.md/persistence.md` and
  `lat.md/finance-night.md` that SQLite phase-commit is the durability boundary and Night
  passes are idempotently recomputed, removing the "journal" claim; or (b) add an intent
  table written before the Night pass and reconciled on open
  (`night_pass_intent(run_id, tick, pass_id, status)`), with commit marking `done` in the
  same transaction as the postings and reopen replaying only `pending` rows.
- Positive regression scenario: kill between two Night passes, reopen, resume; ledger
  posting ids and terminal NAV equal an uninterrupted run.
- Negative regression scenario: if a journal is added, a crash after intent-write but
  before postings must replay the pass once (not zero, not twice); assert posting count
  equals the uninterrupted run.

---

## LOW-1: `writeFileAtomic` does not fsync the parent directory

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/persistence/atomic-write.ts#writeFileAtomic:14-40`;
  `#writeFileAtomicExclusive:47-86`
- Why: the file is fsynced and then renamed (or linked), but the containing directory is
  never fsynced. Rename is atomic, yet on power loss the directory entry may not be
  durable, so the destination can revert to the previous file or vanish. The doc comment
  claims crash safety for the artifact content; it does not cover the rename's durability.
- Exact fix: after `rename`/`link`, open the parent directory and `fsync` it (best-effort
  on platforms that reject directory fsync), then close.
- Positive regression scenario: simulated crash after rename but before dir fsync recovers
  either the old complete file or the new complete file, never a truncated one.
- Negative regression scenario: normal write still returns and the destination contains
  the new bytes.

---

## LOW-2: Stale design-doc reference in the probe brief

- Severity: Low
- Evidence class: source-verified
- File/symbol: `lat.md/remediation-state.md#Canonical state and persistence` (does not
  exist)
- Why: the prompt cites `lat.md/remediation-state.md#Canonical state and persistence` for
  hash recompute and snapshot dedupe rules, but no `remediation-state.md` exists in
  `lat.md/`. The current owner is `lat.md/persistence.md#Canonical state and persistence`.
- Exact fix: update the prompt/reference to point at
  `lat.md/persistence.md#Canonical state and persistence` (and
  `lat.md/provenance-integrity.md#Snapshot integrity`).
- Positive regression scenario: link resolution finds the section.
- Negative regression scenario: a stale link is reported by the doc checker rather than
  silently ignored.
