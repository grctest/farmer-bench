# Testing prompt: The dispatcher / phase-budget stress farmer

Audit report for `prompts/testing_prompts/07-dispatcher-phase-stress-farmer.md`. Re-derived from the current tree on 2026-12-28 with source inspection and fixed-seed (`--seed 1`) local dispatcher probes. No live model provider was invoked.

## Verdict

**Conditional pass** — the dispatcher plumbing survives saturated round budgets, night rejection, call-id conflicts, multi-day sleep, and a full 365-day clock rollover while committing every phase to snapshots. Six contract gaps remain, led by the absence of batch-level rollback that section 3.4 of the prompt assumes, dry-run previews being rejected at Night despite the documented contract, and the three-strike lock not counting pre-handler validation rejections.

- Technical support: 14/14 source symbol anchors resolve; 16 cited source files and 6 cited `lat.md` docs resolve; probes ran with `--seed 1`.
- Economic result: not reinterpreted; no scoring rule was changed. Year rollover probe confirmed normal year-1 completion under plumbing-only systems.

## Evidence summary

| Stage | Result | Evidence class |
|---|---|---|
| 1. Phase budgets | Pass: per-phase limits enforced; 10th call auto-closes with `phaseClosed`; `lockedUntilPhase` reported. Gap: pre-handler validation rejections do not count toward the 3-strike lock. | `doc-verified`, `source-verified`, `runtime-probed` |
| 2. Night gates | Pass for mutations and reads. Gaps: `dry_run` previews are rejected at Night (contradicts docs); `availableTools` still advertises mutations; Night calls charge phantom rounds. | `doc-verified`, `source-verified`, `runtime-probed` |
| 3. Idempotency | Pass: identical replay is cached with no extra round/transcript; reused `callId` with changed args is a `CALL_ID_CONFLICT`; duplicate mutation does not double-post. | `doc-verified`, `source-verified`, `runtime-probed` |
| 4. Batches | Per-call atomicity works, telemetry records attempts, misplaced phase-advance is rejected. No batch-level rollback exists (prompt section 3.4 expects rollback). | `doc-verified`, `source-verified`, `runtime-probed` |
| 5. Sleep / advance | Pass: `parseSleepRequest` bounds `(1, 30]`, `MAX_END_DAY_TRANSITIONS` = 5, horizon clamp works, every simulated phase commits a snapshot. Gap: final transcript entry can lag the last commit. | `doc-verified`, `source-verified`, `runtime-probed` |
| 6. Result codes | Pass: `toolStatusForCode` derives `ok`/`queued`/`partial`/`rejected`/`error` consistently and envelopes match. | `doc-verified`, `source-verified`, `runtime-probed` |
| 7. Progress | Pass: 30 saturated calls auto-closed three phases; a real work order completed; all 1,464 phase commits persisted; rollover reached year 1, day 1 and invariants passed. | `doc-verified`, `source-verified`, `runtime-probed` |

## Report contents

- [verification.md](verification.md)
- [phase-budgets.md](phase-budgets.md)
- [night-gates.md](night-gates.md)
- [idempotency.md](idempotency.md)
- [batches.md](batches.md)
- [sleep-advance.md](sleep-advance.md)
- [result-codes.md](result-codes.md)
- [progress.md](progress.md)
- [findings-and-fixes.md](findings-and-fixes.md)

## Method

- Evidence classes used: `doc-verified` (requirement read in `lat.md`/`README.md`), `source-verified` (named implementation inspected), `runtime-probed` (fixed-seed script executed and output observed), and `unverified`.
- Probes: `probes/probe-dispatcher-stress.seed1.ts` (stages 1-6 with full systems for the fast stages), `probes/probe-targeted.seed1.ts` (forced Night session, handler-level 3-strike, immediate idempotency, commit accounting), `probes/probe-dry-run.seed1.ts` (daytime dry-run), `probes/probe-year-rollover.seed1.ts` (full year with physics systems disabled for host performance).
- No `src/`, test, catalog, config, or `lat.md/` files were modified.
- Every cited `src/...ts#symbol` was checked for file presence, declaration and occurrence count; every cited `lat.md` document resolves.
- The full-system 1,460-tick run (`probe-dispatcher-stress.seed1.ts` without `PROBE_SKIP_YEAR`) was attempted and exited `1` with `SQLITE_FULL` after ~27 minutes: the probe opened the store with the default `snapshotMode: 'phase'` and full per-phase grid snapshots filled the 10 GiB `/tmp` tmpfs. Season attempts use `snapshotMode: 'nightly'` (`src/farmbench/season/attempt.ts:505`), so production attempts are not affected; the year-rollover probe therefore exercises dispatcher/clock/persistence plumbing with the physics tick systems removed. Full-system ticking is covered by the heavy-phase probes and by the repository's existing test suite.
