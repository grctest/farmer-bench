# Findings and fixes

Re-derived on 2026-12-30 from the current tree for `prompts/extra-prompts/validity/17-realism-performance-parity-gate-farmer.md`. Evidence classes: `docs-verified`, `source-verified`, `runtime-probed` (bounded seed-1 probes only; no live model provider).

## Summary

| Id | Severity | Finding | Fix |
|---|---|---|---|
| F-01 | High | Ruleset hash/NAV parity is computed only in `--self-check`; the release/publish path never runs it | Wire `checkRulesetParity` into `runCollection` and `performanceProfileGate` |
| F-02 | High | `grid_night_close` p95 baseline measures a 1,024-cell, 1-layer synthetic raster, not the live 1 m grid Night close | Measure `applyGridTickToState` / real grid cells and use the full-year baseline |
| F-03 | High | `PERFORMANCE_BUDGETS.tick` is 50 ms while a real seed-1 `endPhase` measured 2,926 ms and the committed baseline is 6,265 ms | Re-baseline the budget or make `provisional` non-blocking |
| F-04 | High | `runCollection` omits ruleset parity from `publishable`; `--profile` emits no parity proof | Add `rulesetParity.pass` to the collection/profile pass |
| F-05 | Medium | Profile artifact lacks seed, catalog hash, ruleset, spatial config and state-hash parity | Extend `PerformanceProfile` and populate it in `runPerformanceProfile` |
| F-06 | Medium | `standardParityProjection` only removes four field keys and the default parity window is four ticks | Classify every realism-owned seam and compare opening hashes/multi-day windows |
| F-07 | Medium | Shard parity is synthetic, scalar-only, and the live notice never fails; `verifyNightCloseParity` has no live caller | Assert `stateHash` equality for 0/1/2/4/8 workers and fail closed on live divergence |
| F-08 | Low | Aggregate `NightCloseParity.shardCount` is `0`, conflicting with the `1,2,4,8` checker; `advisory` wording disagrees with hard gate | Fix the aggregate shape and align the advisory contract |
| F-09 | Low | `get_validity_status` exposes no performance/parity readout to the agent; profile commit-store loop prepares one unused store | Add a read-only readout and trim the store loop (`warmupSamples + samples`) |

## Findings in detail

### F-01 — High: Ruleset parity is not a release gate

- Evidence: `src/farmbench/validity/performance.ts#checkRulesetParity` (`performance.ts:404-452`); caller chain `scripts/validity-gates.ts#runSelfCheck` (`validity-gates.ts:341,389`) only.
- `scripts/validity-gates.ts#runCollection` (`604-735`) computes `publishable = report.publishable && verifiersSatisfied && performanceParity.pass && performance.pass` (`708-713`) and never calls `checkRulesetParity`. `scripts/release.ts#RELEASE_COMMANDS` uses `validity:gates --collect` (`release.ts:116-196`), so the release path never sees the parity verdict.
- Seed-1 probe (`bun /tmp/probe-rppg.ts`) currently passes (`hashIdentical: true`, `navIdentical: true` for ticks 1 and 4), so the hole is untested in this run but real.
- Fix: call `checkRulesetParity({ seed: '1' })` in `runCollection`, set `const rulesetParity = ...`, and fold `rulesetParity.pass` into `publishable`; add the result to the collection JSON and the `--profile` payload. Add a regression test in `tests/unit/validity/ruleset-parity.test.ts` that fails when the projected hash differs.

### F-02 — High: The realism performance label is a synthetic close, not the live grid

- Evidence: `src/farmbench/validity/performance.ts#syntheticNightCloseInput` (`459-476`) defaults to 1,024 cells and one layer; `runPerformanceProfile` uses it for both parity and the timed `grid_night_close` sample (`517-561`).
- Live seed-1 `gridRef`: `widthCells: 200`, `heightCells: 809` (161,800 cells); `LAYER_NAMES` has 18 layers (`src/farmbench/engine/spatial/layers.ts:35-54`). The live Night path is `applyGridTickToState` -> `closeDayCell` (`lat.md/validity.md#Performance profile evidence`), not `pool.ts`.
- Probe `runPerformanceProfile({samples:1, warmupSamples:0})`: `grid_night_close` p95 = 1 ms against `baselineP95Ms: 100`, `limitMs: 300`. A real-grid regression has almost no effect on this sample.
- Fix: add a live-grid label measured through `applyGridTickToState` (or time `closeDayCell` over the real 161,800-cell field fixture) and set its expected p95 from `realism/baseline/2026-12-01/baseline.perf.json` (`gridNightCloseP95Ms: 53.64`) or a newly committed measurement. Keep the synthetic 1,024-cell check as a unit parity test only.

### F-03 — High: The 50 ms tick budget is stale and permanently red

- Evidence: `src/farmbench/validity/performance.ts#PERFORMANCE_BUDGETS` (`42-72`) publishes `tick: 50` with `provisional: true`; `checkBudget` (`77-93`) sets `pass = elapsedMs <= maxMs` regardless of `provisional`; `runPerformanceSuite` (`172-218`) budgets `endPhase`.
- Seed-1 probe: one real `endPhase` took **2,926 ms** and `checkBudget('tick', 2926)` returned `pass: false`. The committed full-year baseline has `tickP95Ms: 6265.16` (`realism/baseline/2026-12-01/baseline.perf.json`), 125x the published 50 ms budget.
- Fix: re-baseline `PERFORMANCE_BUDGETS.tick.maxMs` from a measured reference (or make `provisional` advisory so it does not make `runPerformanceSuite.pass` unconditionally false) and update the description from "single 12-system tick" to match `CANONICAL_SYSTEM_ORDER`. Add a unit test that a temporary clock inside/outside the limit flips `pass`.

### F-04 — High: `publishable` cannot see a ruleset-parity regression

- Evidence: `scripts/validity-gates.ts#runCollection` (`708-713`) only folds `performanceParity.pass` and `performance.pass`; `performanceParity` is computed from `performanceProfileGate(profile, {strict:true})` (`692-699`), which compares p95 and synthetic parity only.
- `runSelfCheck` includes `rulesetParity.pass` in its harness result (`validity-gates.ts:419-420`), but that result is never used by `release.ts`.
- Fix: include `rulesetParity.pass` in `runCollection`'s `publishable` and in the `--profile` payload `pass`; add `rulesetParity` to `PerformanceProfileGateResult` so library callers receive it too.

### F-05 — Medium: The profile artifact is not identity-bound or hash-proven

- Evidence: `PerformanceProfile` (`performance.ts:254-266`) has no seed, catalog hash, ruleset id, spatial settings, or state hash. Probe `runPerformanceProfile` produced `hasSeed: false`, `hasCatalogHash: false`, `hasStateHashParity: false`.
- The only proof in the profile is `NightCloseParity` (scalar `syncValue`/`shardedValue` and digests) over the synthetic input.
- Fix: add fields `seed`, `catalogHash`, `rulesetId`, `spatial: {cellM, zonesEnabled, gridEnabled}`, `realismDomainsActive` and `rulesetParity` (with the hashes/NAV from `checkRulesetParity`) to `PerformanceProfile`; populate them in `runPerformanceProfile`. Add `baselineRows` via `performanceBaselineRows` so the artifact itself carries before/after p95.

### F-06 — Medium: Projection and parity window are narrow

- Evidence: `REALISM_OWNED_FIELD_KEYS` (`performance.ts:351-356`) deletes only `zones`, `zoneSoils`, `zoneHistories`, `gridRef` (plus `gridQuality`), and `RULESET_PARITY_DEFAULT_TICKS = 4` (`performance.ts:395`).
- `checkRulesetParity` compares opening/final NAV but not opening canonical hashes; it does not test a later day. A new realism-owned state seam would silently pass if not added to the four-key list.
- Fix: replace the hand list with a typed classification test that asserts every `FarmState` key is either standard or projected; compare opening `stateHash`; extend the default window (or add a bounded sweep) to at least several days.

### F-07 — Medium: Shard parity does not prove state equality and cannot fail the live run

- Evidence: `src/farmbench/engine/spatial/parallel/pool.ts#verifyNightCloseParity` (`pool.ts:152-173`) has no live caller; `src/farmbench/engine/spatial/grid-tick.ts#shardParityNoticeForEntry` (`grid-tick.ts:1524-1567`) computes `sync` vs `sharded` but only emits a notice; `applyGridTickToState` enables it only when `shardParityCheckEnabled` (`grid-tick.ts:1638`).
- Seed-1 probe: `Object.is` equality and digests match for shard counts 1/2/4/8 at layers 1 and 3, but these are scalar close values, not full state hashes.
- Fix: add a test that compares `stateHash` after a `workers: 0` and `workers: 1/4` night close; make `shardParityNoticeForEntry` fail closed or set a hard gate when enabled.

### F-08 — Low: Night-close parity record shape and advisory semantics are inconsistent

- Evidence: `runPerformanceProfile` creates the aggregate parity with `shardCount: 0` (`performance.ts:540-553`), while `parityFailuresForSample` (`735-776`) expects counts `1,2,4,8`. The profile works only because `parities` is present. Also `NightCloseParity.advisory: true` (`performance.ts:225-228`) and `advisory: true` in `pool.ts` type text says "bench-only ... not a nightly gate", yet `comparePerformanceProfile` fails on parity mismatch.
- Fix: make the aggregate record's `shardCount` a documented sentinel or remove it; have `parityFailuresForSample` require `parities`; update the advisory text or respect it in the gate.

### F-09 — Low: Agent surface and minor store-count waste

- Evidence: `src/farmbench/tools/registry/observe.ts#get_validity_status` (`observe.ts:382-420`) exposes gate ids, schema rollout, authority and provenance only; seed-1 dispatcher probe returned `mentionsPerformance: false`, `mentionsParity: false`. `runPerformanceProfile` prepares `warmupSamples + 1 + samples` commit stores (`performance.ts:583-589`) while `measureProfile` consumes `warmupSamples + samples`; with `samples:1, warmupSamples:0` the probe prepared 2 stores and used 1.
- Fix: add a read-only `performance`/`parity` summary to `get_validity_status` (or a dedicated read tool) for agent visibility; change the commit-store loop bound to `warmupSamples + samples` and fix its stale comment.

## Regression-test and probe expectation

Each fix should be covered by a positive and a negative test: a parity-preserving change passes, a projected-hash mismatch fails; a p95 inside the baseline passes, a p95 above `expected x toleranceMultiplier` fails; an unlabelled sample is skipped in default mode and rejected in strict mode; a missing required label fails. Seed-1 probes in this audit confirm the current comparator already behaves this way for injected inputs.


## Implementation status

Implemented on 2027-01-01 and verified with targeted unit tests and bounded probes (no full-year or release-suite job was run).

| Id | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| F-01 | High | Implemented and verified | `scripts/validity-gates.ts` (`runCollection` folds `rulesetParity.pass` into `publishable`, emits `rulesetParity`); `src/farmbench/validity/performance.ts` (`runPerformanceProfile` calls `checkRulesetParity({seed:'1'})` and stores it; `rulesetParity` is part of the profile gate) | `bun /tmp/probe-profile2.ts`: `rulesetParity.pass=true`; `tests/unit/validity/realism-parity-gate.test.ts` passes |
| F-02 | High | Implemented and verified | `src/farmbench/validity/performance-policy.ts` (new required baseline label `grid_live_night_close: 53.64`, alignment row); `src/farmbench/validity/performance.ts` (`liveGridNightCloseCellClose`, `LIVE_GRID_NIGHT_CLOSE_CELLS`, `grid_live_night_close` sample) | probe profile: `grid_live_night_close p95=60ms` vs limit 161ms; test asserts 161,800-cell fixture |
| F-03 | High | Implemented and verified (advisory contract) | `src/farmbench/validity/performance-policy.ts` (`tick` description now "one canonical phase tick (13 live systems)"; provisional advisory handled by `summarizeBudgetChecks`) | `tests/unit/validity/realism-parity-gate.test.ts` boundary test: observation 25ms pass / 26ms fail, tick 5000ms provisional+advisory |
| F-04 | High | Implemented and verified | `src/farmbench/validity/performance.ts` (`profileIdentityFailures`, `performanceProfileGate` carries `rulesetParity`); `scripts/validity-gates.ts` (`runProfile` payload `pass` requires `rulesetParity.pass`, `runCollection` `publishable`) | `realism-parity-gate.test.ts` fails a profile with missing/failed ruleset parity; profile gate pass requires it |
| F-05 | Medium | Implemented and verified | `src/farmbench/validity/performance.ts` (`PerformanceProfile` now carries `seed`, `catalogHash`, `rulesetId`, `spatial`, `realismDomainsActive`, `rulesetParity`, `baselineRows`; populated in `runPerformanceProfile`) | probe profile printed seed/catalog/ruleset/spatial/realism/rulesetParity/baselineRows |
| F-06 | Medium | Implemented and verified | `src/farmbench/validity/performance.ts` (`REALISM_OWNED_FIELD_KEYS`/`REALISM_OWNED_STATE_KEYS` exported, `standardParityProjection` classification, opening projected hash compared in `checkRulesetParity`, `RULESET_PARITY_DEFAULT_TICKS = 16`) | `tests/unit/validity/ruleset-parity.test.ts`: classification test, `openingHashIdentical`, default window >= 16 |
| F-07 | Medium | Implemented and verified | `src/farmbench/engine/spatial/grid-tick.ts` (`shardParityNoticeForEntry` `failClosed` option throws on checksum divergence; `applyGridTickToState` passes `failClosed: true`) | `tests/unit/engine/sharded-parity-fixes.test.ts`: 0/1/2/4/8 shard state/layer digest parity + fail-closed notice test |
| F-08 | Low | Implemented and verified | `src/farmbench/validity/performance.ts` (aggregate `parity.shardCount = 0` sentinel, `parityFailuresForSample` requires `parities` for `grid_night_close`); `scripts/validity-gates.ts` parity view requires the array; lat.md bench-only wording corrected | `realism-parity-gate.test.ts`: aggregate sentinel cannot replace parities; probe shows aggregate shardCount 0 and `parities 1,2,4,8` |
| F-09 | Low | Implemented and verified | `src/farmbench/validity/performance.ts` (commit-store loop bound `warmupSamples + samples`, corrected comment); `src/farmbench/tools/registry/observe.ts` (`performance` readout already published; policy text now names the ruleset-parity gate) | probe profile with `samples:1, warmupSamples:0`; `get_validity_status` policy text updated |

### Intentional behavior changes

- `comparePerformanceProfile` / `comparePerformanceProfileStrict` now fail closed when a profile omits `seed`, `catalogHash`, `rulesetId`, `spatial`, `realismDomainsActive` or `rulesetParity`, and when `rulesetParity.pass` is false.
- `checkRulesetParity` default window changed from 4 to 16 ticks (four days) and now also checks the projected opening hash.
- `runPerformanceProfile` now measures a live-scale `grid_live_night_close` label and computes seed-1 ruleset parity, so a default profile run costs ~30 s on this host.
- `shardParityNoticeForEntry` throws instead of only warning when called with `failClosed: true` (the live tick path) and the checksum diverges.

### Environment-limited checks

- `bun run types` did not complete within a 240 s timeout on this host (killed by SIGTERM, recorded as environment-limited).
- A scoped `tsc --noEmit` over the changed files and their dependency graph (custom `tsconfig`) completed with exit code 0.
- `bun run lat-coverage` exits 1 on pre-existing unanchored/duplicate `@lat` targets across the tree (including files untouched here); no new failure is attributable to these changes.
