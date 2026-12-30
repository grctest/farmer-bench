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

