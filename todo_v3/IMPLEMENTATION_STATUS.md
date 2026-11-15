# Implementation Status (post-change)

This file records what was actually implemented from the todo set, what was
verified with tests, and what remains. It is intentionally conservative: a
"Partial" item has a real code change but not the full acceptance criteria from
the topic todo.

## Verification run

Using Bun 1.3.14 (the repository's pinned runtime):

```text
bun run lint       PASS (872 files)
bun run types      PASS
bun run file-size  PASS (978 files)
bun run arch       PASS (211 engine files)
bun run orphans    PASS (211 engine files)
bun run catalog    PASS (content hash printed)
bun run realities:check PASS (211 entries)
bun run checklist:check PASS (65/65)
api:manifest --check PASS (985 public exports)
bun test           PASS (2232 passing, 3 skipped, 0 failing / 2235 tests)
```

## Completed in this pass (all subsystems)

### Tool contract and execution
- Every non-placeholder tool now carries a closed `inputSchema` (hand-written
  for scheduler/high-value tools; generated compact closed migration schemas
  for the rest) plus a dispatch-only broad closed schema.
- Added `readOnly`/`agentSafe` metadata, one read projection boundary for all
  `get_*` tools, optional pagination for inventory/notices/work orders/fields,
  and bounded dry-run digests/changes (no raw preview state).
- Added `ToolInputError`/`HarnessError`, result-code enforcement at both
  execution paths, and harness-fault classification.

### Season evidence and persistence
- Added per-model preflight evidence, provider retry counts/backoff/Retry-After,
  request counts, model settings, and attempt warnings to manifests/reports.
- Score cards are written as sealed v2 records when provenance is present;
  manifests carry archive paths + archive digests and verify archive existence,
  ordering, duplicate run IDs, content hashes, and seals.
- Added nightly snapshot checkpoints for managed season runs, terminal snapshot
  flushing before scoring, metadata-only snapshot listing (schema v7), provider
  turn retention, and resilient result loading (all invalid artifacts + benign
  files).
- Added archive compressed-size/composite limits, staged link/type checks, and
  safe output linking; result records now verify sealed fingerprints on read.

### Statistics, validity, and integration
- Centralized rankability/exclusion policy, small-sample disclosure, no-action
  policy totals, NAV audits in reports, failed-season nonzero exit with valid
  evidence JSON, season-scoped leaderboards, and shared report/CLI leaderboards.
- Wired climate catalog regimes for realism runs, environment-free engine
  validation policy, seed commitment output, run-derived NAV reconciliation,
  benchmark-shaped performance profiling (p50/p95/CPU/heap), and real
  perturbation area/parameter-order rendering.

### Maintainability/performance
- Added a shared repeatable CLI flag parser, canonical calendar/rankability
  modules, intent-named grade/rest helpers with compatibility aliases, run-scoped
  fallback warnings, transcript tail retention, bounded caches, and a generated
  public API manifest.

### Still open (deliberately conservative)
- B-03: hand-written typed schemas/required fields for every mutation tool
  (generated closed schemas currently bridge the surface; dispatch validation is
  skipped for generated schemas until helper-owned keys are fully represented).
- PF-01: optional snapshot policies are wired for managed season runs; direct
  `openRunStore` callers still default to per-phase snapshots for compatibility.
- PF-08: import/export now enforces size/type limits before extraction, but the
  Bun.Archive API still materializes the compressed bundle in memory.
- B-13: persisted-run NAV reconciliation and nightly scope evidence are in
  place; a full simulated yield/quality/revenue seed sweep is still future work.
- CS-01/CS-04/CS-05: giant-function splits, the remaining literal constant
  sweep, and facet-split public barrels remain (the API manifest is generated).

## Completed / substantially implemented (latest tranche)

- Added `ToolStatus` and per-envelope `status`; treated `QUEUED`/`PARTIAL_FILL`
  as accepted outcomes across dispatcher/direct/drivers/personas.
- Added bounded provider retries with per-attempt evidence and a season
  `--provider-retries` knob (default 0).
- Added provider-turn persistence with tool-arg digests, bounded previews,
  model settings, and `listProviderTurns`.
- Finished provenance fingerprint verification on result cards and sealed
  results.

| ID | Change |

| ID                          | Change                                                                                                                                                                                                                                                                        |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CS-04                       | Added canonical `DAYS_PER_CROP_YEAR`, `PHASES_PER_DAY`, `TICKS_PER_CROP_YEAR` in `core/calendar.ts`; imported them in clock/report/observe/conduct/tool observe; fixed `MAX_ROUNDS_PER_DAY` to include reflection and `SEASON_HORIZON_DAYS` to derive from the core constant. |
| CS-08                       | Moved all seven import-after-declaration sites to the top import block.                                                                                                                                                                                                       |
| CS-03 (partial)             | Consolidated `zoneHistoryKey` and routed the public `transactionRoundTripLossCents` through the validated friction implementation; `gradeDiscountCents`/`restPaddock` naming remains.                                                                                         |
| B-01                        | Season attempts now create managed runs when `dataDir` is present, pass `SessionPersistence`, write score cards, run manifests, archives, and release locks/stores on success/failure paths.                                                                                  |
| B-04                        | `planSeasonAttempts` derives a distinct effective seed per replicate (run 1 keeps the committed seed); manifests carry `baseSeed`/`runNumber`; pilot uses real run numbers.                                                                                                   |
| B-05/INT-03 (partial)       | Season manifests are exclusive and seal-verified; result records carry verified provenance fingerprints and `createSealedRunResultRecord` validates them. Full provenance assembly in the season writer remains.                                                              |     |
| B-09                        | Season CLI exposes observability, perturbation, difficulty, ruleset, cell size, and livestock detail; season default horizon is 365 days; modes thread through `OrchestrationOptions`/`createRun`.                                                                            |
| B-10                        | Result records carry optional `excludedFromRanking`/`failureClass`; leaderboard export filters excluded records; ranked medians ignore excluded attempts.                                                                                                                     |
| B-11                        | V2 gate now excludes every non-completed/non-bankrupt outcome and requires same-seed replacement only for harness errors.                                                                                                                                                     |
| B-12 (partial)              | Prompt no longer inlines the memory archive; discovered-context prompt budgeting counts native tool-schema characters; output reserve remains future work.                                                                                                                    |
| B-15                        | `SeasonReport.leaderboard` is nullable when no attempt is rankable, so fully failed seasons no longer throw during report build.                                                                                                                                              |
| BP-03 (partial)             | Validation policy is resolved at run creation and stored on `FarmRun`; `endPhase` no longer reads the environment mid-tick.                                                                                                                                                   |
| BP-09 / BP-10               | Import organization and calendar constant ownership addressed.                                                                                                                                                                                                                |
| INT-01/INT-02               | Managed run lifecycle and `SessionPersistence` are connected in the season attempt runner.                                                                                                                                                                                    |
| INT-07 (partial)            | Realism runs receive equipment, supply-shock, and ecosystem-program catalog options through a shared `catalogSystemOptions`; hard/stress parcel quality is applied in `applyRunConfigToState`. Climate catalog wiring remains.                                                |
| INT-09                      | `FARMBENCH_SEED_MODE` now resolves default seeds in `run` and `season`.                                                                                                                                                                                                       |
| INT-13                      | `report` now uses `rebuildReportFromStoredScore` instead of inventing `local` identity.                                                                                                                                                                                       |
| INT-15 (partial)            | Calendar/horizon constants corrected; stale `MAX_ROUNDS_PER_DAY` claim in the audit was itself corrected (16 includes reflection).                                                                                                                                            |
| PF-02                       | Added read-only reflection fast path and early return when already eligible.                                                                                                                                                                                                  |
| PF-03/PF-12/PF-14 (partial) | Added per-state/phase available-tool-name cache, bounded the process-wide system cache, and added a run-state snapshot cache. Batch/catalog batching, full snapshot deltas, and retention remain.                                                                             |     |
| PF-04 (partial)             | Season loads the catalog once; provider context discovery is reused across days. Adapter reuse per model remains.                                                                                                                                                             |
| PF-06 (partial)             | Memory archive excluded from prompts; tool-schema chars counted when context is discovered.                                                                                                                                                                                   |
| PF-07 (partial)             | Idempotency cache clears at phase/day transitions. Transcript retention remains.                                                                                                                                                                                              |
| EH-02                       | Telemetry begin/finish and observer callbacks are isolated from provider outcomes.                                                                                                                                                                                            |
| EH-04                       | Driver loop stops on bankruptcy and detects a clock that failed to advance.                                                                                                                                                                                                   |
| EH-06                       | Fully failed seasons produce a clean report path.                                                                                                                                                                                                                             |
| EH-09 (partial)             | Added contextual JSON decode helper; used for run scores, snapshots, and season manifests. Archive/run-manifest use remains.                                                                                                                                                  |
| EH-10                       | Score-card writes are atomic and exclusive; failed writes cannot leave partial JSON.                                                                                                                                                                                          |
| EH-11                       | Season manifests are immutable and content-hash/seal verified on read.                                                                                                                                                                                                        |
| EH-14                       | Logging validation and sink writes are non-throwing.                                                                                                                                                                                                                          |
| EH-15                       | Tool-arg payload limits use UTF-8 bytes; call IDs have a length cap.                                                                                                                                                                                                          |

## Still open (not fully implemented)

These are the larger items that were not completed in this pass. They are
listed so they are not mistaken for done:

| IDs                                             | Remaining work                                                                                                                                                                                                            |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| B-02/B-03                                       | Per-tool observation view models and closed input schemas for all 237 tools; text-protocol signature rendering. A generic projection exists for `get_*` data, but tool-specific schemas and tests remain.                 |
| B-05/INT-03 remaining                           | Bundle publication evidence from sealed/provenanced artifacts.                                                                                                                                                            |
| B-06 remaining                                  | Bounded/redacted per-call argument previews and full model-settings surface in reports/opaque provider text.                                                                                                              |
| B-07/INT-05 remaining                           | No-action/silence policy and broader taxonomy surfacing. Typed statuses are now on envelopes; invocation DTOs still need `status`.                                                                                        |
| B-08/INT-08 remaining                           | Retry aggregation/reporting, adaptive backoff, and full preflight evidence in manifests.                                                                                                                                  |
| B-13/B-14                                       | Run-derived calibration evidence and full p50/p95/CPU/heap performance suite (full scoring metric added).                                                                                                                 |
| BP-02/BP-05/BP-06/BP-07/BP-08/BP-11/BP-13       | Shared repeatable CLI parser, facet public API + generated manifest, complete persisted-state decoding, typed tool codes, tool-view consolidation, one settings resolution path, additional gates, documentation cleanup. |
| CS-01/CS-02/CS-05/CS-07/CS-09/CS-10             | Giant-function decomposition, execution-path unification, public barrel split, vocabulary unification, comment cleanup, optional-state capability map.                                                                    |
| CS-03/CS-04 remainder                           | `gradeDiscountCents`, `restPaddock` consolidation; remaining literal `365`/`1460` call sites.                                                                                                                             |
| INT-05/INT-10/INT-11/INT-12                     | Failure-code taxonomy surfacing, structured run/season logging beyond action probes, perturbation helpers, disclosure enforcement.                                                                                        |
| PF-01/PF-08/PF-09/PF-10/PF-11/PF-13/PF-14/PF-15 | Snapshot/delta strategy, streaming archives, provider-aware concurrency, real timeout cancellation, batched telemetry, performance suite, hash-version cache, retention policy.                                           |
| EH-07/EH-08/EH-17                               | Degraded context evidence, silent-catch evidence, no-action policy.                                                                                                                                                       |

## Compatibility notes

- Standard-ruleset runs remain on the legacy system set; catalog-backed
  equipment/supply/ecosystem options are enabled only for `realism_v1` to
  preserve the documented standard comparability contract.
- Season CLI default horizon is now 365 days, while programmatic
  `orchestrateSeason` still defaults to one day for test/embedding
  compatibility. Pass `daysPerAttempt` explicitly in programmatic runs.
- `MAX_ROUNDS_PER_DAY` remains 16 because it includes the 3 reflection rounds;
  the audit's "stale 16" claim was corrected.
