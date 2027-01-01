# Prompt: The concurrent-rollback snapshot farmer

Integrity audit for `prompts/extra-prompts/integrity/15-concurrent-rollback-snapshot-farmer.md`.
Re-derived from current source and fixed-seed (`--seed 1`) runtime probes on 2026-12-29.

## Verdict after implementation (2026-12-31)

**Satisfied — transactional batch rollback is wired and every mutable seam is restored.**

- `invokeBatch` now snapshots every mutable seam, restores the pre-batch snapshot on the first
  rejected call, and returns `BATCH_ROLLED_BACK` envelopes with `rolledBack`, `failedIndex`,
  `preStateHash` and `postStateHash`. Accepted siblings no longer survive a sibling failure.
- `restoreSessionMutable` re-clones grid entries and copies maps on restore (snapshots stay
  immutable and repeat restores work), captures/restores transcript entries, call-id
  fingerprints, harness faults, `gridWorld.lastStats` and roll-up cache version/stats, and
  keeps failure counts and locked calls monotonic without mutating the snapshot.
- `get_observation` discloses `batchPolicy: 'transactional'` and `rollbackAvailable: true`
  through `withObservationRounds`.
- `ProviderSemaphore`, `commitSessionPhase` and `assertStateInvariants` remain correct as
  originally verified.

Evidence: `probes/probe-rollback.seed1.after.out`, targeted unit tests, and the
[Implementation status](findings-and-fixes.md#implementation-status-2026-12-31) section.

## Original audit verdict (2026-12-29)

**Not satisfied — the transactional batch rollback is not wired into the live dispatcher.**

- `snapshotSessionMutable` captures most mutable seams and `restoreSessionMutable` restores them,
  including monotonic 3-strike counters, grid state and the durable checkpoint.
- But `restoreSessionMutable` has **zero production callers**: `invokeBatch` takes a snapshot only
  to compute idempotency keys, phase and round counters, then runs every call independently.
  A failing call never discards its siblings' effects; `rolledBack`/`failedIndex` are declared
  but never produced.
- `restoreSessionMutable` itself has defects: snapshot↔live grid aliasing breaks a second restore,
  `callIdFingerprints` and `harnessErrors` are not captured, the rollup cache is only partially
  cleared, and transcript restore is length-only.
- `ProviderSemaphore` and `commitSessionPhase` behave as documented (FIFO grants, exact trim math).

## Report contents

- [verification.md](verification.md) — anchors, evidence classes, environment limits
- [01-orientation.md](01-orientation.md) — what the observation discloses before a batch
- [02-mutable-seam-coverage.md](02-mutable-seam-coverage.md) — `restoreSessionMutable` seam-by-seam
- [03-monotonic-counters.md](03-monotonic-counters.md) — 3-strike lock survival
- [04-grid-and-cache.md](04-grid-and-cache.md) — grid deep copy and rollup cache
- [05-evidence.md](05-evidence.md) — fixed-seed probe result and truth-vs-intent
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact fixes

## Evidence classes

| Class | Meaning |
|---|---|
| `source-verified` | Symbol/file/line read in the current tree |
| `runtime-probed` | Observed from `probes/probe-rollback.seed1.ts` with `--seed 1` |
| `doc-verified` | Checked against the non-test `lat.md/` docs and `README.md` |

Probe output: [probes/probe-rollback.seed1.out](probes/probe-rollback.seed1.out)

## Method

- Read `lat.md/runner-internals.md`, `lat.md/engine-support.md`, `lat.md/invariants.md`,
  `lat.md/state-seams.md` and `README.md` first.
- Verified every cited symbol in `src/` and its live-caller chain (`rg`).
- Ran one fixed-seed (`--seed 1`) dispatcher + persistence probe covering orientation, snapshot,
  mixed batch, restore, monotonic strikes, durable truncation, grid aliasing, rollup cache and a
  two-session `ProviderSemaphore`.
- No full 365-day live dispatcher year was run: ~9 s per simulated day makes year-scale live runs
  impractical here. Year-scale reasoning leans on source verification and short probes.
