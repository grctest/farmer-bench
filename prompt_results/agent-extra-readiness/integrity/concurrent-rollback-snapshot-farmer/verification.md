# Verification

Re-derivation on 2026-12-29 against the current `src/`, `lat.md/`, and runtime tree.
Evidence classes: `source-verified`, `runtime-probed`, `doc-verified`.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Production callers |
|---|---|---|---|---|
| `src/farmbench/runner/session-snapshot.ts#snapshotSessionMutable` | yes | yes | yes | 1 (`dispatcher.ts:1849`) |
| `src/farmbench/runner/session-snapshot.ts#restoreSessionMutable` | yes | yes | yes | **0** (test only) |
| `src/farmbench/runner/session-snapshot.ts#cloneGridStore` | yes | yes | yes | 1 (`session-snapshot.ts:90`) |
| `src/farmbench/runner/semaphore.ts#ProviderSemaphore` | yes | yes | yes | 1 (`season/orchestration.ts:296`) |
| `src/farmbench/runner/session-commit.ts#commitSessionPhase` | yes | yes | yes | 2 (`phase-advance.ts:162,204`) |
| `src/farmbench/runner/limits.ts#MAX_TRANSCRIPT_ENTRIES` | yes | yes | yes | 2 (`limits.ts:17` decl; `session-commit.ts`) |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | hub + dispatcher + facade |

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/runner-internals.md#Session snapshots and perturbation` | yes |
| `lat.md/runner-internals.md#Concurrency and commit helpers` | yes |
| `lat.md/engine-support.md#Zone commits and spatial health` | yes |
| `lat.md/invariants.md#Invariant hub` | yes |

Read in full before code inspection: `lat.md/runner-internals.md`,
`lat.md/engine-support.md`, `lat.md/invariants.md`, `lat.md/state-seams.md`, `README.md`.
No `plans/`, `deferred/`, `lat.md/tests/**` or `lat.md/.cache/**` docs were read.

## Runtime probe

- Script: `probes/probe-rollback.seed1.ts`
- Output: `probes/probe-rollback.seed1.out`
- Command:
  `bun prompt_results/agent-extra-readiness/integrity/concurrent-rollback-snapshot-farmer/probes/probe-rollback.seed1.ts`
- Seed: `1`; runtime ~17 s; exit 0.
- Covered: orientation keys/tools, mixed batch independence, direct snapshot/restore of every
  seam, 3-strike monotonic counters, durable checkpoint truncation, grid deep-copy and aliasing,
  rollup-cache clearing, two-session `ProviderSemaphore` order and world isolation,
  `assertStateInvariants` after restore.

## Limitations

- Full 365-day live dispatcher years were not run: each simulated day takes ~9 s in this
  environment, so year-scale evidence would exceed practical limits. Short fixed-seed (`--seed 1`)
  probes plus source verification and the committed seed-1 reference tooling
  (`scripts/reference-year.ts`, `realism/bench/bench.json`) were used for year-scale context; no
  long-run claim is asserted from an unexecuted year.
- No live model provider was invoked.
- The probe did not force a hard handler fault, so the `harnessErrors` omission is
  `source-verified` only.

## Summary

- Prompt anchors checked: 7; missing: 0; unexported: 0.
- Critical finding: `restoreSessionMutable` has zero production callers; live batches are
  independent.
- Additional findings: snapshot re-aliasing on restore, two uncaptured seams, partial rollup
  cache reset, length-only transcript restore, snapshot mutation, stale `lastStats`, missing
  batch-policy disclosure.


## Post-implementation verification (2026-12-31)

Fresh evidence after the fixes. The original audit evidence above is unchanged.

| Command | Result |
|---|---|
| `bun test tests/unit/runner/invoke-batch-independence.test.ts` | 14 pass, 0 fail, 77 expect() calls (39.8 s) |
| `bun test tests/unit/cross-session-cache-isolation.test.ts` | 6 pass, 0 fail (45.5 s) |
| `bun test tests/unit/zz-todo-v3-contracts.test.ts -t "snapshot/restore covers mutable transcript and round state"` | 1 pass, 0 fail (10.7 s) |
| `bun test tests/unit/runner/dispatcher-telemetry.test.ts` | 3 pass, 0 fail (10.1 s) |
| `bun test tests/unit/runner/m6-batch-bait.test.ts` | 2 pass, 0 fail (9.7 s) |
| `bun prompt_results/agent-extra-readiness/integrity/concurrent-rollback-snapshot-farmer/probes/probe-rollback.seed1.ts > prompt_results/.../probes/probe-rollback.seed1.after.out` | exit 0; fresh probe captured |
| `bunx biome check src/farmbench/runner/session-snapshot.ts src/farmbench/runner/dispatcher.ts src/farmbench/tools/tool-codes.ts tests/unit/runner/invoke-batch-independence.test.ts tests/unit/zz-todo-v3-contracts.test.ts` | 0 errors, 5 warnings (pre-existing style warnings) |
| `lat check` | 262 pre-existing repository errors (missing test sections and over-long leading paragraphs in unrelated files); the edited `runner-internals.md` section was not flagged |

Fresh probe highlights (`probes/probe-rollback.seed1.after.out`):

- `orientation.disclosesSnapshotSeams: true`; `matchingObservationKeys` includes `batchPolicy`
  and `rollbackAvailable`.
- `afterBatch`: `ok:[false,false]`, `codes:["BATCH_ROLLED_BACK","UNKNOWN_TOOL"]`,
  `hasRolledBackField:true`, `logEntrySurvivedBatch:false`, `stateChanged:false`.
- `afterRestore`: `stateHashMatchesPreBatch:true`, `restoredStoreAliasesSnapshot:false`,
  `restoredRoundsByPhaseAliasesSnapshot:false`, `restoredIdempotencyAliasesSnapshot:false`,
  `gridChecksumMatchesPreBatch:true`, `rollupEntriesAfterRestore:0`,
  `rollupVersionAfterRestore:1 === rollupVersionBeforeBatch:1`.
- `gridAliasing`: `liveEntryAliasesSnapshotEntry:false`,
  `mutatedSnapshotAfterLiveChange:false`, `secondRestore.gridChecksumMatchesBeforeMutation:true`.
- `afterCommitRestore.durableAfterRestore` equals `durableBefore`.
- `afterStrikeRestore.thirdCallLocked:true` (monotonic counters preserved).

Environment limits (recorded honestly):

- A scoped `tsc --noEmit` over the touched files timed out at 180 s because it resolves the full
  dependency graph; no type error was observed before the timeout.
- Full 365-day live dispatcher runs were not executed (unchanged from the original audit).
