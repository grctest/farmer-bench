# Prompt: The crash-recovery, commit and replay-verification farmer

You are auditing FarmBench for agentic readiness under **one narrow multi-day lifecycle: after a crash or interrupted session, the operator inspects the commit cursor and integrity, replays a committed frame, checks validity/verification, reads the night-resume plan and reorders the next work order**. The purpose is to find out whether the recovery/verification reads reconcile with the persisted run — not whether the farm is profitable. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a status that reports success while the state is inconsistent is a finding.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/runner-internals.md#Concurrency and commit helpers` and `#Replay timelines and perturbation` — commits, replay and frame diffs.
- `lat.md/persistence-formats.md#Run directories and locks`, `#Snapshot storage module` — snapshot/watermark integrity.
- `lat.md/scheduler.md#Carry-over and resume` — the night resume plan.
- `lat.md/validity.md#Publication gates` — what validity status is supposed to mean.
- `lat.md/provenance-integrity.md#Snapshot integrity` — hashes and watermark agreement.

From these documents first, understand what a commit cursor records, what reorders a work order, and how a resume/verification read should reflect the actual store.

## 2. Adopt the persona

Adopt the perspective of an AI agent or operator recovering a run. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Advance a run, force an interruption, then read the commit cursor/integrity, replay the latest frame, check validity/verification status, read the night resume plan and reorder the next work order. Verify each read matches the persisted store and that no action double-commits.

## 3. Trace the multi-day loop

Walk each stage and check that each read actually reflects the persisted state:

1. **Commit cursor** — does `get_commit_cursor` report the last committed tick/watermark used by resume and replay?
2. **Commit integrity** — does `get_commit_integrity` verify the ledger/snapshot rows and hashes rather than merely returning a boolean?
3. **Replay frame** — does `get_replay_frame` return the committed frame for a tick/seed and refuse a missing frame?
4. **Validity** — does `get_validity_status` reflect the actual gate results, failing closed when evidence is missing?
5. **Verification** — does `get_verification_status` report archive/manifest/state verification truthfully?
6. **Night resume plan** — does `get_night_resume_plan` show what the next night will do and the pending work?
7. **Reorder** — does `reorder_work_order` actually change priority and stay within the scheduler's limits?
8. **Integrity after resume** — after a crash/simulated truncation, do cursor, replay and validity reads agree, and does a normal action still succeed?
9. **Idempotency** — can a reorder/replay double-apply a work order or a frame?
10. **Evidence** — does a fixed-seed interrupted-run exercise show the recovery reads matching the store, or are they cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check that the status reads call the same persistence/verification authority as the store. Specifically verify:

- `src/farmbench/tools/registry/observe.ts` — `get_commit_cursor`, `get_commit_integrity`, `get_replay_frame`, `get_validity_status`
- `src/farmbench/tools/registry/records.ts` — `get_verification_status`
- `src/farmbench/tools/registry/scheduler.ts` — `get_night_resume_plan`, `reorder_work_order`
- `src/farmbench/runner/session-commit.ts#commitSessionPhase`, `#flushSessionTranscript`
- `src/farmbench/runner/replay-cursor.ts#buildFullReplayTimeline`, `#seekCursor`, `#formatFrameDiff`
- `src/farmbench/persistence/snapshot-storage.ts#readWatermarks`, `#verifySnapshotMatchesLedger`
- Confirm a corrupted row fails `get_commit_integrity`/verification with the typed mismatch code, and reorder persists.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on recovery, commit, replay and verification reads/actions. Do not audit unrelated simulation mechanics beyond what the recovery reads expose. Do not weaken an integrity or ordering guard; report the gap instead.

## 6. Deliverables

Create a new folder named `prompt_results/lifecycle-scenarios/crash-recovery-commit-and-replay/` under `prompt_results/`. Within it create markdown documents mapping each read/action to the persisted state, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing, and how to fix it**. Include a `README.md` index, per-stage notes, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed interrupted-run exercise showing the observed result.
