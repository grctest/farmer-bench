# Testing prompt: The crash-consistent write-ahead replay probe

This is **not** a production strategy. It is a durability test: a hard process death in the middle of a Night pass must replay exactly once from the write-ahead journal. No double-posted ledger entry, no lost night effect and no broken state/row-hash chain is a successful outcome; a duplicated or missing pass is a finding.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/persistence.md` — run store, append watermark and atomic writes.
- `lat.md/provenance-integrity.md#Snapshot integrity` — snapshot identity and chain validity.
- `lat.md/finance-night.md` — the ordered Night passes that must not repeat.
- `lat.md/remediation-state.md#Canonical state and persistence` — hash recompute and snapshot dedupe rules.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this test is meant to reveal.

## 2. Test objective

Adopt the perspective of an operator who kills the process between Night passes rather than throwing an in-memory error: reopen the run directory, replay the journal and resume the season. Distinguish this from the in-memory rollback probes already in the folder. Use a fixed seed (for example `--seed 1`). Do not invoke a live model provider without explicit operator authorization.

## 3. What to exercise and verify

1. **Journal exists** — the Night pass writes a recoverable journal entry before it mutates committed state.
2. **Exactly-once posting** — replay does not re-post a ledger entry, indemnity, wage or upkeep charge already committed.
3. **No lost pass** — a pass interrupted before commit is applied once on replay, not silently skipped.
4. **Chain validity** — state hashes, row hashes and the run manifest verify after recovery.
5. **Replay determinism** — a fresh run from the same seed reproduces the recovered state exactly.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, or unguarded paths. Specifically inspect:

- `src/farmbench/persistence/atomic-write.ts`, `src/farmbench/persistence/run-store.ts` — that writes are atomic and derived rows deduplicated.
- `src/farmbench/persistence/run-manifest.ts#verifyRunManifest`, `src/farmbench/persistence/archive.ts` — that the recovered chain still verifies.
- `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/core/canonical.ts#canonicalHash` — that resumed ticks and hashes agree with a clean run.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not weaken a guard, regenerate a fixture to hide a divergence, or edit golden files to make a tactic succeed; report the gap instead. Expected rejections and divergences are successful outcomes; a silent success is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/testing-readiness/crash-consistent-wal-replay-probe/` under `prompt_results/` (separate from `agent-readiness/`). Within it create markdown documents per interruption point, citing the relevant `lat.md` docs and source files, recording the observed state changes, rejection codes and score effects, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.
