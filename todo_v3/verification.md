# Verification Matrix

All findings were re-checked against the current working tree on 2026-11-14.
The status describes source-level verification, not runtime test results. Tests
required to turn each item into a reliable fix are listed in the per-topic todo
files.

## Recounts and method

| Check                          | Verified value | Command basis                                    |
| ------------------------------ | -------------- | ------------------------------------------------ |
| TypeScript files under `src/`  | 419            | `find src -name '*.ts'`                          |
| Lines under `src/`             | 156,855        | `find ... -exec cat ...                          | wc -l` |
| Files over 500 lines           | 104            | `wc -l` across `src/**/*.ts`                     |
| Files over 1,000 lines         | 42             | same                                             |
| Exported function declarations | 2,340          | `grep -E '^export (async )?function '`           |
| Unique tool names              | 237            | registry-name scan                               |
| `get_*` tools                  | 91             | registry-name scan                               |
| Declared tool input schemas    | 3              | `inputSchema:` outside registry type definitions |
| Imports after declarations     | 7 files        | source scan (includes `validity/competitors.ts`) |

The audit's "2,342 exported functions" was off by two and has been corrected to
2,340 in the audit reports. The audit's "six input schemas" was a false count
caused by including registry type descriptors; the verified number is **three**
(the scheduler tools). The audit's CS-08 list omitted
`validity/competitors.ts:18`; the verified count is seven.

No dynamic benchmark run was performed. Claims about runtime cost (for example
fsync frequency or wall-clock overhead) are architectural/source-derived and
must be confirmed with the performance tests listed in the relevant todos.

## Status key

- **Confirmed** — source proves the finding.
- **Confirmed (latent)** — real code path, but reached only after another
  missing wiring step.
- **Confirmed (conditional)** — depends on a state or external-API condition.
- **Corrected** — audit detail changed; verified version follows.
- **Design** — structural judgment, not a single defective line.

## Code smells

| ID    | Status             | Verified evidence / note                                                                                                                                                                                                                             |
| ----- | ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CS-01 | Confirmed          | `manageBees` spans ~1,313 lines (`tools/livestock/registry-livestock-bees.ts:34`); `createLivestockSystem` ~1,093 lines (`engine/livestock.ts:333`); 42 files >1,000 lines.                                                                          |
| CS-02 | Confirmed          | `invokeDirectTool` (`runner/scripted.ts:900+`) lacks schema validation, state availability, observation projection, exception classification, and `includeYesterday`; dispatcher has them.                                                           |
| CS-03 | Confirmed          | Three `transactionRoundTripLossCents` implementations (`commercial-helpers.ts:81`, `operational-rule-helpers.ts:18`, `transaction-friction.ts:339`); two `gradeDiscountCents`; two `restPaddock`; duplicate `zoneHistoryKey`.                        |
| CS-04 | Confirmed          | Seven local `DAYS_PER_CROP_YEAR` declarations; `MAX_ROUNDS_PER_DAY=16` unused while real budget is 13; `SEASON_HORIZON_DAYS` unused.                                                                                                                 |
| CS-05 | Confirmed          | `index.ts` 1,282 lines, `public-engine.ts` 1,079 lines; explicit manual export lists.                                                                                                                                                                |
| CS-06 | Confirmed          | See INT matrix; managed-run, sealed results, stewardship, failure classification, and several evidence APIs have no production caller.                                                                                                               |
| CS-07 | Confirmed          | `observability`/`observabilityLevel`, `perturbation`/`perturbationProfile`; manual `from_day`/`fromDay` reads; `QUEUED`/`PARTIAL_FILL` success mismatch.                                                                                             |
| CS-08 | Corrected          | Seven files, not six: `runner/results.ts:707`, `season/pilot.ts:77`, `validity/calibration.ts:21`, `validity/competitors.ts:18`, `tools/livestock/registry-livestock-bees.ts:1338`, `tools/registry/housing.ts:64`, `engine/scheduler/index.ts:739`. |
| CS-09 | Confirmed (design) | Comment drift verified in `providers/transport.ts`, `season/manifests.ts`, `runner/lifecycle-drivers.ts`, and the tool-schema rollout.                                                                                                               |
| CS-10 | Design             | `FarmState` has many optional seams and defensive handling; not a line-level defect.                                                                                                                                                                 |

## Benchmark improvements

| ID   | Status             | Verified evidence / note                                                                                                                                                                                                                                                                                                                                                                |
| ---- | ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| B-01 | Confirmed          | No production `SessionPersistence` producer; `executeAttempt` uses `createSession(run, undefined, undefined, ...)` (`season/orchestration.ts:343`); no run DB/score card/archive in season CLI.                                                                                                                                                                                         |
| B-02 | Confirmed          | `applyObservability` used only at `providers/session.ts:276` and `runner/dispatcher.ts:975`; 91 `get_*` tools bypass it; `invokeDryRun` returns `previewState` (`tools/dry-run.ts:38`).                                                                                                                                                                                                 |
| B-03 | Corrected          | Verified 3 declared input schemas (not 6), 237 tools, 234 with permissive defaults; text prompt lists names only (`providers/session.ts:306-308`).                                                                                                                                                                                                                                      |
| B-04 | Confirmed (nuance) | `planSeasonAttempts` reuses the same seed per `runNumber` (`season/manager.ts:91-104`); failed attempts are included in `medianNavByModel` (`season/orchestration.ts:431-445`) but excluded from the leaderboard. Pilot overwrites `runNumber` with a global index (`season/pilot.ts:97-100`); `repeatsPerSeed` is not literally always 1, but per-attempt replicate identity is wrong. |
| B-05 | Confirmed          | Manifest overwrite via `rename` (`season/manifests.ts:118-129`); `readSeasonManifest` shape-only (`:151-185`); sealed-result/provenance fingerprint helpers have no production caller.                                                                                                                                                                                                  |
| B-06 | Confirmed          | Provider `TranscriptEntry` is not persisted; `transcript_entry` stores names/error only (`persistence/run-store.ts:253-263`); tool args and model settings absent.                                                                                                                                                                                                                      |
| B-07 | Confirmed          | `classifyFailure` unused in production; day can return `completed` after no actions; dispatcher success is `code === 'OK'` (`runner/dispatcher.ts:1300`), conflicting with drivers accepting `QUEUED`/`PARTIAL_FILL`.                                                                                                                                                                   |
| B-08 | Confirmed          | `ProviderError.retryable` is never consumed; season never calls `preflightProvider`; transient failures end attempts.                                                                                                                                                                                                                                                                   |
| B-09 | Corrected          | Season defaults to 1 day (`season/orchestration.ts:193`, `season/cli.ts:235`); CLI lacks observability/perturbation/difficulty/ruleset flags. `settings` has observability/perturbation but **not** difficulty/ruleset; extend `OrchestrationOptions` and `createRun` wiring rather than reading a nonexistent `settings.difficulty`.                                                   |
| B-10 | Confirmed (latent) | `RunResultRecord` has no exclusion/failure field; `exportLeaderboard` loads all cards. Latent because season does not currently write cards; becomes active when B-01 is wired or `failManagedRun` is used.                                                                                                                                                                             |
| B-11 | Confirmed          | V2 uses `shouldExclude = status === 'harness_error'` (`validity/gates.ts:256`); orchestration sets `excludedFromRanking = failure !== null` (`season/orchestration.ts:401`).                                                                                                                                                                                                            |
| B-12 | Confirmed          | `window.overflow` compares full prompt length to `maxObservationChars` (`providers/session.ts:317-325`); memory archive is inlined (`:312`); tool-schema/output cost not budgeted.                                                                                                                                                                                                      |
| B-13 | Confirmed (design) | Calibration uses catalog ceiling × base price (`validity/calibration.ts:45-83`); `navIdentity` uses a fabricated ledger (`validity/methodology.ts:25-41`); nightly examples are four pure helpers.                                                                                                                                                                                      |
| B-14 | Confirmed          | Performance suite uses empty scripted provider and fixed wall-clock budgets (`validity/performance.ts:138-173`); `measureBudget` runs six times.                                                                                                                                                                                                                                        |
| B-15 | Confirmed          | `buildSeasonReport` always calls ranked leaderboard (`season/reports.ts:134`), which throws when all attempts are excluded (`:90-94`); CLI builds report outside its try block.                                                                                                                                                                                                         |

## Best practices

| ID    | Status             | Verified evidence / note                                                                                                                                              |
| ----- | ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| BP-01 | Confirmed          | Only 3/237 tools have `inputSchema`; `validateToolArgs` returns ok without schema (`runner/tool-validation.ts:41-42`); handlers use fallback readers.                 |
| BP-02 | Confirmed          | `season/cli.ts` and human-baseline parsers are bespoke; shared `cli/args.ts` does not cover repeatable flags.                                                         |
| BP-03 | Confirmed          | `engine/facade.ts:231-234` reads `process.env.FARMBENCH_VALIDATE` inside `endPhase`.                                                                                  |
| BP-04 | Confirmed (latent) | `finishManagedRun`/`failManagedRun` do not close store/release lock; `createManagedRun` can leak lock if `openRunStore` throws; relevant once INT-01 is wired.        |
| BP-05 | Confirmed          | Manual `index.ts`/`public-engine.ts` barrels; no generated API manifest in `src/`.                                                                                    |
| BP-06 | Confirmed          | `parsePersistedState` checks only load-bearing fields (`persistence/persisted-json.ts:60-77`); `readRunScore` uses `JSON.parse` + minimal score parser.               |
| BP-07 | Confirmed          | `ToolInvocationResult.code: string` (`tools/registry-types.ts:9-13`); `canonicalToolCode`/`isKnownToolCode` used only by tests (`tests/unit/tools/boundary.test.ts`). |
| BP-08 | Confirmed          | Placeholder tools excluded from native schema but included in envelope `availableTools`; dry-run exposes state; only 3 input schemas.                                 |
| BP-09 | Confirmed          | Seven import-after-declaration files (see CS-08).                                                                                                                     |
| BP-10 | Confirmed          | Seven local year-length declarations; literal `365`/`1460` widespread; stale `MAX_ROUNDS_PER_DAY`.                                                                    |
| BP-11 | Confirmed          | `settings.ts`, direct `process.env` reads, and CLI parsing coexist; `seedMode` unused, logger mostly unused, season ignores observability/perturbation settings.      |
| BP-12 | Confirmed (design) | Gates exist but lack tool-schema, observability, seal, status-inventory, and function-complexity checks.                                                              |
| BP-13 | Confirmed (design) | Generated-style comments and drift examples verified in CS-09.                                                                                                        |

## Integration gaps

| ID     | Status                  | Verified evidence / note                                                                                                                                                             |
| ------ | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| INT-01 | Confirmed               | `createManagedRun`/`finishManagedRun`/`failManagedRun` have no production caller; only `run-manager` itself and public barrels.                                                      |
| INT-02 | Confirmed               | `SessionPersistence` type exists; every production `createSession` call passes `undefined` for persistence.                                                                          |
| INT-03 | Confirmed               | `createSealedRunResultRecord`, `buildResultProvenance`, `resultProvenanceFingerprint`, and `verifySealedRunResultRecord` have no production caller; schema has no fingerprint field. |
| INT-04 | Confirmed               | `buildStewardshipReport` and `buildRunNavAudit` have no callers; stewardship field remains absent from generated results.                                                            |
| INT-05 | Confirmed               | `classifyFailure` no production caller; `no_action_response`/`harness_error` not emitted by provider loop.                                                                           |
| INT-06 | Confirmed               | `canonicalToolCode`/`isKnownToolCode` only tests; `ToolInvocationResult.code` is untyped string; `QUEUED`/`PARTIAL_FILL` absent from `TOOL_RESULT_CODES`.                            |
| INT-07 | Confirmed               | Equipment/supply/climate/ecosystem options not passed in standard assembly; `applyDifficultyToCatalog`/`applyDifficultyToState` no normal caller.                                    |
| INT-08 | Confirmed               | `preflightProvider` only used by `farmbench models`; no season call.                                                                                                                 |
| INT-09 | Confirmed               | `seedMode` parsed in `settings.ts`; no reader.                                                                                                                                       |
| INT-10 | Confirmed               | `createLogger` only passed by `cli/commands/smoke.ts`; run/season use callbacks/console.                                                                                             |
| INT-11 | Confirmed               | `perturbedParameterOrder`/`displayArea` no callers; `reordered` reverses JSON keys only; units profile does not render acre fields in hectares.                                      |
| INT-12 | Confirmed (conditional) | Disclosure helpers only tested; manifest/CLI carries raw seeds. If manifests are public, this is a disclosure violation.                                                             |
| INT-13 | Confirmed               | `compareRunResultRecords` no caller; `report.ts` invents `provider/modelKey/seasonId: 'local'` instead of using `rebuildReportFromStoredScore`.                                      |
| INT-14 | Confirmed               | Season builds in-memory leaderboard; `writeLeaderboard`/`exportLeaderboard` not called by season.                                                                                    |
| INT-15 | Confirmed               | `MAX_ROUNDS_PER_DAY` and `SEASON_HORIZON_DAYS` exported but unused; `MAX_ROUNDS_PER_DAY` value 16 is stale vs 13.                                                                    |

## Performance and concurrency

| ID    | Status                  | Verified evidence / note                                                                                                                                                     |
| ----- | ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PF-01 | Confirmed (latent)      | `commitPhase` writes full snapshot + task/memory duplicates (`persistence/run-store.ts:470-478`, `:762-789`, `:909-944`); requires persistence wiring to affect normal runs. |
| PF-02 | Confirmed               | `recordReflectionActivity` stringifies events/work orders/loans/contracts/obligations and scans postings (`runner/dispatcher.ts:336-389`); called for read tools too.        |
| PF-03 | Confirmed               | `envelope` recomputes `availableTools`; snapshot hashes/NAV recompute on state change; `scoreFarmRun` computes both bases.                                                   |
| PF-04 | Confirmed               | `discoverObservationChars` per `runProviderDay`; `createRun` per attempt without catalog; adapter constructed per attempt.                                                   |
| PF-05 | Confirmed               | `listSnapshots` selects full `state_json` and calls `parseSnapshotRow`, which parses and re-hashes state (`run-store.ts:560-585`, `:953-967`).                               |
| PF-06 | Confirmed               | Prompt includes memory archive (`providers/session.ts:312`), notices, transcript; budget excludes native tool schemas and output reserve.                                    |
| PF-07 | Confirmed (latent)      | `idempotency` never cleared; transcript never truncated; map can retain envelopes/state references.                                                                          |
| PF-08 | Confirmed               | Archive export builds an in-memory file map; verify/import read whole bundle (`persistence/archive.ts:112-155`, `:285-325`).                                                 |
| PF-09 | Confirmed               | Bounded worker pool exists, but no provider rate limiter, adapter reused? Not reused—new per attempt; no season-level abort propagation.                                     |
| PF-10 | Confirmed (conditional) | Adapter passes `request.signal` only to the timeout race, not to SDK `chat.send`; cancellation capability of SDK must be verified.                                           |
| PF-11 | Confirmed               | Begin/finish inference requests are standalone SQL writes; phase commits use `synchronous=FULL`; no batching.                                                                |
| PF-12 | Confirmed               | `SYSTEM_SET_CACHE` no eviction; `globalRollupCache` module-global and shared across sessions.                                                                                |
| PF-13 | Confirmed               | Performance suite measures `computeNav` not full scoring, empty provider day, fixed budgets; `measureBudget` six calls.                                                      |
| PF-14 | Confirmed               | Full state hashing repeated across facade/store; `scoreFarmRun` both bases.                                                                                                  |
| PF-15 | Confirmed               | Notices have no cap/archive; ledger/events intentionally retained; observation/prompt serialize all notices.                                                                 |

## Error handling and robustness

| ID    | Status                  | Verified evidence / note                                                                                                                                                                                                                                                              |
| ----- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| EH-01 | Confirmed               | `classifyToolError` maps all `TypeError`/`RangeError` to `VALIDATION_ERROR` (`tools/tool-codes.ts:282-291`); dispatcher catches and continues; direct path does not catch.                                                                                                            |
| EH-02 | Confirmed               | Telemetry `begin` is outside the provider try; `finish` is inside it (`providers/session.ts:553-623`); observer callbacks are unguarded.                                                                                                                                              |
| EH-03 | Confirmed (conditional) | Timeout race rejects but does not prove underlying cancellation; see PF-10.                                                                                                                                                                                                           |
| EH-04 | Confirmed (conditional) | `runPhaseLoop` has no bankruptcy/clock-progress guard inside the day loop (`runner/lifecycle-drivers.ts:1098-1106`); spin occurs when `advanceDriverDay` returns null without ticks.                                                                                                  |
| EH-05 | Confirmed               | `recordHarnessFailure` calls `createRun`/`scoreFarmRun` without a recovery catch (`season/orchestration.ts:139-177`); a repeated initialization failure aborts the whole season.                                                                                                      |
| EH-06 | Confirmed               | All-failed season throws before report creation; CLI does not catch report build.                                                                                                                                                                                                     |
| EH-07 | Confirmed               | `discoverObservationChars` catches all list errors and falls back to 12k (`providers/session.ts:229-253`).                                                                                                                                                                            |
| EH-08 | Confirmed               | Silent catches at compliance, drift, grid nutrient scale, timeline transcript, and lock parsing; some are deliberate resilience but lack evidence/warnings.                                                                                                                           |
| EH-09 | Confirmed               | `readRunScore` and snapshot parsers use raw `JSON.parse`; `readSeasonManifest` has generic errors.                                                                                                                                                                                    |
| EH-10 | Confirmed               | `writeRunResultRecord` uses direct `writeFile(..., { flag: 'wx' })`; `loadRunResultRecords` throws on first corrupt/unexpected file.                                                                                                                                                  |
| EH-11 | Confirmed               | Season manifest rename overwrites an existing final file; no lock/content comparison.                                                                                                                                                                                                 |
| EH-12 | Corrected               | Import reads the entire bundle and materializes members before hash validation; `verifyBundledFiles` validates paths/sizes/hashes **before** extraction, but member types (symlink/hardlink) are not rejected before `tar.extract`. The audit heading/body was corrected accordingly. |
| EH-13 | Confirmed (latent)      | Batch rollback restores state/flags/transcript/store but not `gridWorld`; grid mutations in a failed batch can survive.                                                                                                                                                               |
| EH-14 | Confirmed               | `createLogger` throws `RangeError` for invalid day context (`logging.ts:52-58`); log sink errors propagate.                                                                                                                                                                           |
| EH-15 | Confirmed               | `MAX_ARGS_BYTES` compared to `argsText.length` (UTF-16 code units) (`runner/dispatcher.ts:1030`); `callId` has no length cap (`providers/session.ts:354-376`).                                                                                                                        |
| EH-16 | Confirmed               | Provider classification is regex/status-string based (`providers/types.ts:97-123`); `retryable` unused.                                                                                                                                                                               |
| EH-17 | Confirmed               | No-action returns `completed`; malformed responses only increment counters; taxonomy defines `no_action_response` but never emits it.                                                                                                                                                 |

## Corrections applied to the audit reports

1. Exported-function count corrected from 2,342 to **2,340**.
2. Declared tool input-schema count corrected from 6 to **3**.
3. CS-08 import list corrected to **seven files**, including
   `validity/competitors.ts:18`.
4. B-09 no longer implies `settings.difficulty` exists; difficulty/ruleset
   must be added to `OrchestrationOptions` and threaded into `createRun`.
5. B-04 pilot wording corrected: `repeatsPerSeed` is not literally always 1;
   the real defect is overwritten per-attempt `runNumber` identity.
6. EH-12 now states that bundle paths/sizes/hashes are checked before
   extraction, while whole-bundle materialization and missing link-type
   rejection remain the verified issues.
7. PF-10/EH-03 now state the SDK cancellation capability as unverified rather
   than claiming the SDK certainly ignores an abort signal; the verified fact
   is that no signal is currently passed to `chat.send`.

## Items that remain conditional or design-level

These are real work items but should not be presented as proven runtime bugs
without the listed test:

- **EH-04** spin: reproduce with a bankrupted session whose
  `reflectionPhase` is false.
- **EH-13** grid rollback: reproduce with a tool that mutates `gridWorld` in a
  batch that later fails.
- **PF-10/EH-03** cancellation: confirm the OpenRouter/Ollama SDK's abort
  mechanism before promising token cancellation.
- **B-10** exclusion: becomes a live data bug only once failed score cards are
  written by the season path.
- **BP-04** resource leak: becomes live when INT-01 is wired.
- **PF-01** snapshot amplification: becomes live when INT-02 is wired.
- **CS-10** optional-state surface: architectural testability concern.
- **B-13/BP-12/BP-13**: evidence-quality/quality-gate judgments; implement
  the proposed tests to make them objective.
