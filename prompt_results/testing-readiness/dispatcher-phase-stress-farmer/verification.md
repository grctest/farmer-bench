# Verification

Re-verified on 2026-12-28 against the current `src/` and `lat.md/` tree with source inspection and fixed-seed (`--seed 1`) local dispatcher probes. No live model provider was invoked.

## Evidence classes

- `doc-verified` — requirement read in `lat.md` or `README.md`.
- `source-verified` — the named file/symbol was inspected in the current tree.
- `runtime-probed` — a fixed-seed script was executed and its output observed.
- `unverified` — not checked in this pass.

## Source symbol anchors

| Anchor | File present | Symbol declared | Identifier occurrences in `src/` |
|---|---|---|---|
| `src/farmbench/engine/clock.ts#PHASE_WINDOWS` | yes | yes | 25 |
| `src/farmbench/runner/dispatcher.ts#invokeToolCore` | yes | yes | 5 |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | yes | yes | 40 |
| `src/farmbench/runner/dispatcher.ts#invokeBatch` | yes | yes | 13 |
| `src/farmbench/runner/dispatcher.ts#sessionOperatorTelemetry` | yes | yes | 6 |
| `src/farmbench/runner/phase-controller.ts#parseSleepRequest` | yes | yes | 3 |
| `src/farmbench/runner/phase-controller.ts#MAX_END_DAY_TRANSITIONS` | yes | yes | 5 |
| `src/farmbench/runner/tool-validation.ts#validateToolArgs` | yes | yes | 3 |
| `src/farmbench/tools/registry-types.ts#toolStatusForCode` | yes | yes | 4 |
| `src/farmbench/tools/dry-run.ts#invokeDryRun` | yes | yes | 4 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | 43 |
| `src/farmbench/persistence/run-store.ts#openRunStore` | yes | yes | 27 |
| `src/farmbench/engine/facade.ts#endPhase` | yes | yes | 16 |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | 9 |

Zero-caller anchors: 0. Unexported anchors: 0. Missing anchors: 0.

## Source files cited

| File | Present |
|---|---|
| `src/farmbench/cli/commands/replay.ts` | yes |
| `src/farmbench/engine/clock.ts` | yes |
| `src/farmbench/engine/facade.ts` | yes |
| `src/farmbench/engine/observe.ts` | yes |
| `src/farmbench/engine/tick.ts` | yes |
| `src/farmbench/persistence/run-store.ts` | yes |
| `src/farmbench/runner/dispatcher.ts` | yes |
| `src/farmbench/runner/invoke-guards.ts` | yes |
| `src/farmbench/runner/limits.ts` | yes |
| `src/farmbench/runner/observability.ts` | yes |
| `src/farmbench/runner/phase-controller.ts` | yes |
| `src/farmbench/runner/session-commit.ts` | yes |
| `src/farmbench/runner/tool-validation.ts` | yes |
| `src/farmbench/runner/timeline.ts` | yes |
| `src/farmbench/tools/dry-run.ts` | yes |
| `src/farmbench/tools/registry-types.ts` | yes |
| `src/farmbench/tools/tool-codes.ts` | yes |

Additional symbols verified: `lockedUntilPhase` (5 occurrences), `phaseLocks` (9), `isTerminatedCallBlocked` (4), `applyObservability` (7), `buildRunTimeline` (3), `runReplayFrames` (2).

## `lat.md` references

| Reference | Resolved | Read |
|---|---|---|
| `lat.md/simulation.md` | yes | in full |
| `lat.md/tools.md` | yes | in full |
| `lat.md/tool-domains.md` | yes | in full |
| `lat.md/error-model.md` | yes | in full |
| `lat.md/runner-internals.md` | yes | in full |
| `lat.md/cli-and-operations.md` | yes | in full |
| `README.md` | yes | in full |

All non-test `lat.md` documents were indexed by heading; the focus docs above plus directly relevant supporting pages (`architecture`, `persistence`, `design-decisions`, `agent-memory`, `public-api`, `providers`, `tool-plumbing`) were read for scope. Domain docs outside the dispatcher surface were scanned only for relevant sections.

## Runtime probes

| Probe | Command | Exit | Output |
|---|---|---|---|
| Fast stages 1-6 | `PROBE_SKIP_YEAR=1 bun prompt_results/testing-readiness/dispatcher-phase-stress-farmer/probes/probe-dispatcher-stress.seed1.ts` | 0 | `probes/probe-fast.seed1.out` |
| Targeted night / strike / idempotency / commit | `bun prompt_results/testing-readiness/dispatcher-phase-stress-farmer/probes/probe-targeted.seed1.ts` | 0 | `probes/probe-targeted.seed1.out` |
| Daytime dry-run | `bun prompt_results/testing-readiness/dispatcher-phase-stress-farmer/probes/probe-dry-run.seed1.ts` | 0 | `probes/probe-dry-run.seed1.out` |
| Full-year rollover plumbing | `bun prompt_results/testing-readiness/dispatcher-phase-stress-farmer/probes/probe-year-rollover.seed1.ts` | 0 | `probes/probe-year-rollover.seed1.out` |

The full-system 1,460-tick run (`probe-dispatcher-stress.seed1.ts` without `PROBE_SKIP_YEAR`) was attempted and exited `1` with `SQLITE_FULL` after ~27 minutes: opening the store with the default `snapshotMode: 'phase'` writes full 1 m grid snapshots per phase and filled the 10 GiB `/tmp` tmpfs. Season attempts set `snapshotMode: 'nightly'` (`src/farmbench/season/attempt.ts`), so production attempts are unaffected. Full-system ticking was covered by the heavy-phase runs, and the year-rollover probe disabled physics systems after session creation to fit the clock/persistence sweep into the window.

## Key observed hashes (seed `1`)

| Scenario | State hash |
|---|---|
| Opening (session) | `05f4e207cc50c37cb50d3d7670b796df3d6a253896de6602945275403f490c29` |
| Morning closed → afternoon | `2fd19c9d9f6c79207433e4acd3e55d9ffc3c2ab34e649bc6db46aedd7524109f` |
| Forced Night session (tick 3) | `a311d247cf448a01f4fae5c653eaf103ad4be87bc60ca53f11d2141a9744be2d` |
| After Night `end_phase` | `23f7d9e4a419afeeb3e2624f28ee5b35f0a024a96b73e7a80f78ea0e76ddcb05` |
| After work-order proposal | `b9e4141bc730a634b9ca5458edae47b7a75b96283b3c2cd960aa1155e346379c` |
| After 3-day sleep | `98a9e701a67a25322a32742cc905cb3441f481ab78eedaa838cc538fd570ee2a` |
| Horizon-clamped sleep | `11c0c7b3856e8d54189fe608f31443ea9faa57bc0e471d7fecd5b5c10ae99bf3` |
| Dry-run preview digest | `08f83f3d9972b67b8388a68a9c5f15761e0f8cf089bcc3a22d2c131614f6e867` |
| Full-year final | `3eb7b385b8d84d71da6c0353a5ecef2db2daf890466b054080b708766b4a41d1` |

## Scope guard

No `src/`, test, catalog, config, or `lat.md/` file was modified. No live model provider was called. No phase window or limit was changed to force a result.
