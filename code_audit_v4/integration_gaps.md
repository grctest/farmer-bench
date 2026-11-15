# Integration Gaps and Unwired Capabilities

This audit explicitly avoids treating "not called" as "dead." In FarmBench, several implemented capabilities are only exercised by tests or public barrels, or are superseded by a partial duplicate. Each is listed with the reason it matters and a concrete wiring plan. Nothing here recommends deleting user-facing functionality.

Severity reflects the impact of leaving the capability unwired.

---

## Summary table

| ID | Capability | Current consumers | Severity | Recommended action |
|---|---|---|---|---|
| IG-01 | Grid phase snapshot/restore | Tests only (`snapshotFieldGrid`, `restoreFieldGrid`) | High (realism) | Persist with phase snapshots; restore in session/run restore |
| IG-02 | Rollup cache reads | No production reader; only dirty bumps | Medium | Wire into zone/soil/scouting readers with per-run cache |
| IG-03 | Full provider preflight | Public API; season uses its own copy | Medium | Use one preflight service in CLI and orchestration |
| IG-04 | Season replacement/closure | Public API; no CLI path | High for harness recovery | Wire same-seed replacement and sealed closure |
| IG-05 | Terminal settlement/clawback | Tests/public API only | Medium (score fidelity) | Integrate into a versioned scoring mode or auxiliary report |
| IG-06 | Direct-path sleep helper | No caller; duplicate of dispatcher sleep | Medium | Consolidate with shared sleep implementation |
| IG-07 | Alternate public barrels | `public-engine.ts`, `ops-surface.ts`, `public/ops.ts` not in `index.ts` | Low–Medium | Document the intended public entry point or export deliberately |
| IG-08 | Validity gates in season flow | Scripts only | Medium | Optional post-season evidence run; store results in report |
| IG-09 | Parallel night-close path | Inline path exported; threaded pool outside `src` | Low (benchmark) | Use only in benchmark harness with parity gate |
| IG-10 | Prompt/schema parity checks | Tests/public API only | Low | Run as post-season audit evidence |
| IG-11 | Mock usage split | Used by mock provider | Low | Normalize zero prompt/completion with total |

---

## IG-01 — Grid snapshot/restore is production-unwired

**Severity: High (realism_v1 replay)**

### What exists

`engine/spatial/grid-tick.ts` implements:

- `snapshotFieldGrid(seed, fieldId, world?)` → `GridTickSnapshot` with rasters, dirty bits, checksum, and thermal fallback arrays (`:877-899`).
- `restoreFieldGrid(snapshot, seed, world?)` → reconstructs a live `GridFieldEntry`, validates checksums and array sizes (`:900-934`).

Tests exercise both (`tests/unit/engine/grid-tick-wiring.test.ts`, `tests/unit/engine/realism-materialization.test.ts`).

### Why it matters

Farm state snapshots persist only `FarmState` (`persistence/run-store.ts:966-996`). The raster truth lives in `GridWorld` outside canonical state (`engine/spatial/grid-tick.ts:160-190`). Therefore:

- `replay` and `restoreRun` reconstruct scalar farm state but not the grid world.
- A realism run resumed from a snapshot restarts with an empty grid store; the next grid tick allocates from scalar soil values and loses raster history.
- Archive/export/import cannot reconstruct realism grid truth.
- The only current grid "snapshot" for rollback is the broken raw `structuredClone` in `session-snapshot.ts`.

### Wiring plan

1. Add a `grid_snapshot` table keyed by `snapshot_id`/`run_id`, storing one JSON record per field:

```sql
CREATE TABLE grid_snapshot (
  snapshot_id INTEGER NOT NULL,
  run_id TEXT NOT NULL,
  field_id TEXT NOT NULL,
  record_json TEXT NOT NULL,
  record_hash TEXT NOT NULL,
  PRIMARY KEY (snapshot_id, field_id),
  FOREIGN KEY (snapshot_id) REFERENCES state_snapshot(id),
  FOREIGN KEY (run_id) REFERENCES run_meta(run_id)
);
```

2. `writeSnapshotImpl` (or a wrapper in `commitPhase`) writes grid records when `run.state.runConfig?.rulesetId === 'realism_v1'` and any field has `gridRef`.
3. `SessionPersistence`/`createSession` accepts an optional grid snapshot loader. `restoreRun` loads the nearest grid records and calls `restoreFieldGrid`.
4. `truncateRunAfter`/`pruneSnapshots` delete `grid_snapshot` rows with their parent snapshots.
5. Archive walk already includes all files in the run directory; no extra archive code is needed once the table exists.
6. For batch rollback, use the same snapshot/restore functions instead of `structuredClone` (PF-01/EH-02).

### Acceptance criteria

- Create a realism run, advance several phases, snapshot, restore into a new session, and compare `snapshotFieldGrid` checksums for every field.
- Replay a realism archive and assert the restored grid checksum at the last tick equals the live run.
- Tamper with one grid record and assert restore fails closed on checksum mismatch.

---

## IG-02 — Rollup cache is bumped but never read

**Severity: Medium**

### What exists

`engine/spatial/parallel/rollup-cache.ts` provides:

- `cachedZoneMean` (`:110-127`)
- `cachedFieldRollup` (`:134-151`)
- `globalRollupCache` (`:159`)
- `notifyZoneCommits` / `markRollupDirty` (`:166-169`)

`markRollupDirty` is called after zone commits (`engine/scheduler/index.ts:374`) and after every grid tick (`engine/spatial/grid-tick.ts:508`). No production code calls the cached readers. The README claims scouting/soil-test/observation readers use the cache; they do not.

### Why it matters

- The cache adds invalidation work (clearing a map and incrementing a version) with no benefit.
- When wired as-is, its global key lacks seed/run identity, which can leak values across concurrent realism attempts.
- `rollupCacheStats` is reported as session telemetry even though it aggregates all sessions.

### Wiring plan

1. Make the cache a session-scoped object (e.g. `RollupCache` in `ToolSession`/`GridWorld`), not a module singleton.
2. Include `seed`, `fieldId`, `zoneId`, `layer`, and version in keys.
3. Replace direct `zoneMean`/`fieldRollup` reads in zone observation, soil tests, scouting, and relevant tool handlers with cached calls.
4. Report per-session cache stats in `sessionOperatorTelemetry`; exclude process-global counters.
5. Keep a parity test proving `cachedZoneMean` equals `zoneMean` for random rasters and dirty versions.

### Acceptance criteria

- Two concurrent realism sessions with the same field IDs and different seeds produce isolated values and hashes.
- Cache hit/miss counts are per session.
- A dirty bump forces exactly one recomputation per zone/layer before hits resume.

---

## IG-03 — Three preflight implementations; one is unused

**Severity: Medium**

### What exists

- `providers/preflight.ts:50-209` — `preflightProvider`, full checks, secret redaction, probe request support.
- `season/cli.ts:119-135` — a CLI preflight for OpenRouter/Ollama.
- `season/orchestration.ts:543-606` — `preflightModels`, a lighter preflight used before the matrix.
- `providers/cli.ts:104-137` — `describeAdapter`, which calls `preflight` and `listModels` separately.

`preflightProvider` has no production caller (it is exported through `public/providers.ts`).

### Why it matters

- Duplicate network calls (especially Ollama, where `preflight()` itself calls `list`).
- Different validation rules: CLI and orchestration may disagree about whether a model is available.
- Preflight has no timeout/abort (EH-06), so any of these paths can hang.
- A failed preflight aborts the entire season, even for models that could still run.

### Wiring plan

Implement one `ProviderPreflightService` that:

- caches results per `(provider, model, adapter instance)`,
- accepts `signal` and `timeoutMs`,
- returns `ProviderPreflightResult`,
- optionally performs a probe request only when explicitly requested,
- records warnings/errors as season evidence.

Use it from `season/cli.ts` (before orchestration) and from `orchestrateSeason` (consume the cached result; do not call again). `providers/cli.ts` uses the same service in discovery-only mode. Keep `preflightProvider` as the implementation behind the service; do not duplicate the logic.

---

## IG-04 — Season archive/replacement/closure helpers are not wired

**Severity: High (harness-error recovery)**

### What exists

`season/manager.ts` implements:

- `archiveSeasonAttempt` (`:159-174`) — attach an archive path without rerunning.
- `replaceHarnessFailedAttempt` (`:235-293`) — declare a same-seed replacement for a harness failure.
- `assertSeasonCloseable` (`:329-386`) — require every attempt completed/failed with an archive; require a started/finished replacement for harness errors.
- `sealSeasonArchives` (`:305-326`) — bind archive content to a seal.
- `SeasonClosureSummary` (`:44-57`) — counts and seal.

No CLI or orchestration path calls these. `orchestrateSeason` writes a manifest directly from in-memory outcomes; it never enforces `assertSeasonCloseable`, never records replacement declarations, and never seals archive content with `sealSeasonArchives`.

### Why it matters

- A harness failure is recorded, but there is no supported way to declare and run the same-seed replacement that the policy requires before closure.
- A season can be "published" without the closure invariants the manager defines.
- The archive seal in the manifest is a content-hash seal, not the archive-content seal implemented by `sealSeasonArchives`; two different notions of seal coexist.

### Wiring plan

1. Add a `season close`/`season repair` CLI path (or extend `season` with `--close-only`/`--replace-harness`) that:
   - reads the progress log/manifest,
   - validates archives,
   - lets the operator declare `replacementOfRunId`,
   - runs only the replacement attempts,
   - calls `assertSeasonCloseable` and `sealSeasonArchives`,
   - writes the final sealed manifest.
2. During normal orchestration, call `archiveSeasonAttempt` immediately after an archive is written, and persist the updated attempt state.
3. If a harness failure occurs, record `replacementRequired: true` in the report; do not silently publish a season that fails closure.
4. Decide whether `archiveSeal` means "manifest content seal" or "archive file-content seal." Use two distinct fields if both are needed; do not overload the name.

### Acceptance criteria

- A season with one harness failure cannot close until a same-seed replacement completes.
- The replacement attempt has a distinct run ID, `replacementOfRunId`, and the original seed.
- The final closure summary reports completed/failed/replaced/archived counts and a verifiable seal.

---

## IG-05 — Terminal settlement and clawback are not part of scoring

**Severity: Medium (score fidelity)**

### What exists

`engine/scoring.ts` implements:

- `accruedLiabilitiesCents` (`:518-526`)
- `liquidationWindowOpen` (`:532-552`)
- `deferredSaleClawbackCents` (`:494-505`)
- `terminalNavAssessment` (`:562-585`)
- `terminalSettlementPayout` (`:605-636`)
- `terminalLiquidationBeatsHolding` (`:645-661`)

Only tests and public engine barrels use them. `scoreFarmRun` computes `forcedLiquidationBreakdown` but does not subtract deferred-sale clawback or accrued interest/tax, and does not apply the liquidation window.

### Why it matters

The score reports a forced-liquidation NAV that is not the actual settlement payout. Two runs with the same NAV can have different deferred-sale exposure, accrued interest, and liquidation timing. The anti-gaming proof `terminalLiquidationBeatsHolding` is also not part of the published validity gates for live attempts.

### Wiring plan

Do not change the default score silently. Instead:

1. Add a versioned scoring mode:

```ts
type ScoringPolicyId = 'nav-v1' | 'settlement-v1';

interface ScoringInput {
  readonly policy: ScoringPolicyId;
  readonly liquidationDay?: number;
  readonly deferredSaleExposureCents?: number;
}
```

2. `settlement-v1` uses `terminalSettlementPayout` for failed/terminated outcomes and keeps `holding` for completed runs, or publishes both.
3. Add `payoutCents`, `clawbackCents`, `accruedLiabilitiesCents`, and `liquidationWindowOpen` to `FarmScoreBreakdown` under an optional `settlement` object.
4. Include the policy ID in `ResultProvenance.scoringHash`; a policy change is a comparability break.
5. Use `terminalLiquidationBeatsHolding` in the exploit/validity sweep for live attempts, not only tests.

### Acceptance criteria

- A failed attempt with deferred-sale exposure and accrued interest has a settlement payout below its forced NAV by exactly the documented adjustments.
- The published leaderboard labels the scoring policy.
- `nav-v1` output remains byte-identical for existing archives.

---

## IG-06 — Direct sleep helper is a duplicate with no caller

**Severity: Medium**

### What exists

`runner/scripted.ts:819-893` defines `_advanceDirectSleep`, a line-by-line mirror of the dispatcher's `advanceSleepDays` (`runner/dispatcher.ts:753-837`). It is not called. The direct path gets sleep behavior through `invokeToolCore`'s dispatcher sleep branch.

### Why it matters

- Two implementations of a complex multi-day transition can drift; the underscore name hides that it is dead.
- The comment says "mirrors the dispatcher's ... step for step" and even acknowledges a "pre-existing parity gap" for scratchpad clearing, so the duplicate is already known to be imperfect.
- A future reader may wire it and introduce a second behavior.

### Wiring plan

1. Move `advanceSleepDays` (and its return type) into `runner/phase-controller.ts`, alongside `parseSleepRequest` and `advanceDriverDay`.
2. Have both dispatcher and direct paths call it. The direct path already shares `invokeToolCore`; the simplest fix is to call the shared function from that branch and remove the private duplicate **after** a parity test proves no behavior change. If removal is not desired, keep a thin deprecated wrapper that delegates to the shared function.
3. Add a test that runs the same sleep request through `direct` and `dispatcher` and compares hashes, reflection flags, and persisted transcript behavior.

This preserves the direct path's functionality while eliminating the duplicate. No user-facing capability is removed.

---

## IG-07 — Alternate public barrels are not reachable from the package entry point

**Severity: Low–Medium**

### What exists

- `src/farmbench/index.ts` exports `public/catalog`, `config`, `core`, `engine`, `ops-config`, `persistence`, `providers`, `runner`, `season`, `tools`, `validity`.
- `src/farmbench/public-engine.ts` exports engine facets but is not exported by `index.ts`.
- `src/farmbench/ops-surface.ts` exports ops facets; it is reachable only via `public/ops.ts`, which `index.ts` does not export.
- `public/runner.ts`, `season.ts`, `tools.ts`, and `validity.ts` are one-line re-exports; check whether the generated facets already cover them.

### Why it matters

The package has one `bin` and no `exports` map (`package.json`), so consumers importing `farmbench` get `index.ts`. If `ops-surface`/`public-engine` are intended public APIs, they are currently unreachable by the documented entry point. If they are internal split points, the extra barrels add ambiguity.

### Wiring plan

- Decide the public entry point. Either export the ops/engine surfaces from `index.ts`, or document that they are internal and add a package `exports` map if this becomes a library.
- Add an API-manifest check that every generated facet is reachable from the entry point or explicitly marked internal.
- Do not delete the barrels; they may be used by external consumers or future packaging.

---

## IG-08 — Validity gates are not part of the season flow

**Severity: Medium**

### What exists

- `season/reports.ts` implements `checkSeasonAttemptArchives` and `collectSeasonEvidence` (`:214-280`), combining archive checks, exploit suites, and dominance evidence.
- `validity/nightly-harness.ts` implements randomized/metamorphic/driver checks.
- `scripts/validity-gates.ts` invokes them.
- The `season` CLI builds a report but does not run these checks or store their result.

### Why it matters

A published season report can be produced without the exploit/dominance/archive evidence the codebase knows how to collect. The evidence exists but is one command away and easy to forget.

### Wiring plan

- Add `--validity` to `farmbench season` (opt-in) that runs `collectSeasonEvidence` after attempts finish and attaches `SeasonValidityEvidence` to the report.
- For publication (`--publish`), require the evidence and fail closed when it is absent.
- Keep `validity:gates` as the standalone local check.
- Store the evidence artifact path in the manifest/report so an auditor can reproduce it.

### Acceptance criteria

- A season report with `validity` enabled contains archive pass/fail rows, exploit violations, dominance risk, and an overall pass flag.
- A publication attempt without required evidence fails with an actionable error.

---

## IG-09 — Parallel night-close path is benchmark-only

**Severity: Low (correctness risk if wired incorrectly)**

### What exists

`engine/spatial/parallel/pool.ts` exports `nightCloseSync`, `nightCloseShardedInline`, and `recombineNightClose`. The threaded worker fan-out is in `scripts/bench/parallel-workers.ts`, outside `src`. The canonical tick does not use either sharded path.

### Why it matters

The README describes a "persistent worker pool" but the production simulation remains single-threaded. That is the right default for determinism, but the benchmark harness should exercise the parallel path so performance claims are measured against a parity-checked reference.

### Wiring plan

- Keep the canonical tick single-threaded.
- In the benchmark harness, run `nightCloseSync` and `nightCloseShardedInline` on identical rasters and assert bit-identical values for 1/2/4/8 workers.
- Use the threaded implementation only with a determinism gate (sorted merges, fixed shard plan) and a feature flag.
- Record `workers`, `fallback`, and `parity` in performance samples.

---

## IG-10 — Prompt/schema parity checks are audit-only

**Severity: Low**

### What exists

`providers/session.ts` implements `comparePromptParity` (`:1320-1346`) and `compareToolSchemaParity` (`:1258-1302`). They are public API/tests only.

### Why it matters

When two adapters serve the same model or a provider changes its schema mapping, parity drift is exactly the kind of change that silently invalidates cross-provider comparisons. The checks exist but are not run in the season flow.

### Wiring plan

- Run both comparisons as part of the optional season validity report.
- Store the parity report in the report/manifest evidence.
- Fail publication when parity diverges for attempts that are supposed to share an interface.

---

## IG-11 — Mock provider usage is internally inconsistent

**Severity: Low**

### What exists

`providers/mock.ts:21-39` returns `usage.totalTokens = tokensUsed` but `promptTokens: 0` and `completionTokens: 0`. `RunResultRecord` validation requires `totalTokens === promptTokens + completionTokens` (`runner/results.ts:447-455`). If a mock run ever flows into a result card with usage, it will fail validation unless normalized.

### Wiring plan

Make the mock report a consistent split, or mark it as `usageAvailable: false` and omit usage from result cards. Do not silently change the mock's deterministic token value; it may be used by tests.

```ts
usage: {
  promptTokens: tokensUsed,
  completionTokens: 0,
  totalTokens: tokensUsed,
}
```

If tests expect `promptTokens: 0`, add a dedicated `usageAvailable` flag and normalize at the result boundary instead.

---

## Integration principles

1. **Wire, do not delete.** Test-only/public-only capabilities are potential integrations; removing them loses functionality and future options.
2. **One authority per concern.** One opening state, one horizon authority, one preflight service, one result record, one grid snapshot format.
3. **Evidence before optimization.** Do not parallelize or cache a path until its output is proven identical to the reference path.
4. **Explicit external APIs.** If a barrel or helper is intentionally public-only, mark it and exclude it from dead-code checks; otherwise wire it into a production caller or document its status.
5. **Preserve contracts.** Tool names, result codes, ledger accounts, and persisted schemas are versioned contracts. Add new fields and aliases; do not silently rename or remove.
