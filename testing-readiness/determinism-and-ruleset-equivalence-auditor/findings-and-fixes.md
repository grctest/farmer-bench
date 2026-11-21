# Findings and fixes — determinism & ruleset-equivalence audit

Severity-ranked. All fixes are **proposals in prose only — no code, rules, golden fixtures, or `lat.md` were edited.** Every finding records its agent-readiness-v2 relevance. "Reproduced" means a seed-1 provider-free probe in `/tmp/opencode/determinism-and-ruleset-equivalence-auditor/`.

## High

### H1 — `stateHash` can report a stale digest after `createSession` mutates state in place
- **Where:** `src/farmbench/runner/dispatcher.ts#createSession:285-302` (in-place write to `run.state.extendedSystems` at `:291-302`); `src/farmbench/engine/facade.ts#stateHash:324-325` + `#snapshot:308-320` + `#navSnapshot:295-306` (identity-keyed caches); `src/farmbench/core/canonical.ts#canonicalStringifyCached:25-27`, `#canonicalHashCached:48-56`, `CANONICAL_STRING_CACHE:16`, cache hits at `:99-100`/`:159`.
- **Symptom (reproduced):** after `stateHash` primes the cache, `createSession(run)` adds `marketRhythm` but `stateHash` keeps returning `a103cd896d…d3f3` while a fresh `canonicalHash` returns `e218760234e…`. A process that hashes before session creation and one that hashes after report different identities for the same logical state.
- **Doc conflict:** `lat.md/design-decisions.md#Immutable state` says state is immutable and identity caching is safe; `lat.md/provenance-integrity.md#Canonical hashing` promises stable identity.
- **Fix:** make `createSession` return a cloned `FarmRun`/`FarmState` (spread `state` and `extendedSystems`) instead of assigning into `run.state`; or initialize `marketRhythm` in `createRun` so sessions are read-only over state. Independently, invalidate `SNAPSHOT_CACHE`/`NAV_CACHE`/`CANONICAL_STRING_CACHE` on any state mutation, or have `stateHash` use uncached `canonicalHash` for the root object. Add a regression asserting `stateHash` before/after `createSession` equals a fresh `canonicalHash`.
- **agent-readiness-v2 relevance:** `agent-readiness-v2/crops-only-farmer/findings-and-fixes.md:132-136` (F-14) and `stage-7-profit.md:42` already flag standard hash instability; H1 is an additional, independent hash-identity break that makes any such comparison unreliable. `agent-readiness-v2/integrated-two-enterprise-farmer/stage-5-work-order-interaction.md:37` shows the project already treats golden-hash changes as a comparability tripwire.

### H2 — `standard` is not hash-frozen under explicit rule flags
- **Where:** `src/farmbench/engine/run-config.ts#resolveLivestockDetail:111-126` (`:115-123` accepts non-herd override for standard), `#resolveSpatialConfig:90-107` (`:95-100` honors `cellM` for standard), `#resolveRunConfig:190-249` (writes `runConfig`), `#applyRunConfigToState:283-338` (`:336` stores it in state); `src/farmbench/engine/facade.ts#createRun:89-108` (explicit-config branch).
- **Symptom (reproduced):** identical opening NAV 26,586,000¢ but four hashes — default `a103cd896d…`, explicit standard `b1305710d1…`, standard+cohort `5e366e6e88…`, standard+cellM1 `6268d7cdfd…`.
- **Doc conflict:** `README.md#Rulesets:14` ("standard runs are bit-identical with or without the realism code present"), `lat.md/architecture.md#Rulesets and comparability`.
- **Fix:** reject non-`herd` `livestockDetail` and non-default `spatial` overrides when `rulesetId === 'standard'` in `parseRunConfig`/`resolveRunConfig` (`run-config.ts:194-201`); alternatively exclude `runConfig` from the hashed state. Add a golden-style regression that standard default and standard explicit produce the same `stateHash`.
- **agent-readiness-v2 relevance:** **this is F-14 there** — `agent-readiness-v2/crops-only-farmer/stage-7-profit.md:42,49`, `crops-only-farmer/findings-and-fixes.md:132-136`, `crops-only-farmer/stage-3-work-orders.md:27,33`. Confirmed and reproduced here.

## Medium

### M1 — `realism_v1` wires undocumented physics (`supplyShocks`, equipment, climate, ecosystem programs)
- **Where:** `src/farmbench/engine/systems.ts#catalogSystemOptions:67-94` (`:76` standard returns `{}`; `:78-93` realism wires equipment/climateCatalog/ecosystemPrograms/supplyShocks), `#standardSystemNames:119`, `#createStandardSystems:161-163`; `src/farmbench/engine/facade.ts#endPhase:239-242`.
- **Symptom (reproduced):** realism system set includes `supplyShocks` where standard does not; catalog option keys for realism are `climateCatalog, ecosystemPrograms, equipment, supplyShocks`.
- **Doc conflict:** `README.md#Rulesets:14` and `lat.md/architecture.md#Rulesets and comparability` describe realism as spatial/cohort detail only.
- **Fix:** document these four catalog-driven systems as part of `realism_v1`, or gate each behind a separate explicit flag so realism changes only spatial/cohort fidelity. Never compare rulesets on one leaderboard; enforce separation in `src/farmbench/runner/results.ts#buildLeaderboard` / validity V1 by rejecting mixed-ruleset boards.
- **agent-readiness-v2 relevance:** **this is F-15 there** — `agent-readiness-v2/crops-only-farmer/stage-7-profit.md:30,42`, `crops-only-farmer/findings-and-fixes.md:139-143`, `crops-only-farmer/stage-4-tending.md:28`. Confirmed and reproduced here.

### M2 — V1 fairness gate trusts a tampered seed commitment when no verifier is supplied
- **Where:** `src/farmbench/validity/gates.ts#evaluateFairness:275-278` (`commitmentVerified = expectedSeedSetHash === undefined || …`), `#evaluateArchives:350` (`if (verifyArchive === undefined) return false;`), `#validityReleaseReport:238-246` (calls `evaluateValidityGates` with no verifiers).
- **Symptom (reproduced):** V1 `pass:true` with `committedSeedSetHash:'TAMPERED-COMMITMENT'` and matching model evidence when no verifier is wired; `pass:false` only when the verifier returns `null`.
- **Doc conflict:** `lat.md/validity.md#Independent verifiers` — "a missing verifier result fails closed."
- **Fix:** make `validityReleaseReport` require the verifier bundle, or invert the default so a missing verifier makes `commitmentVerified=false` and archive verification fail. Update `lat.md/validity.md#Independent verifiers` if the intended policy is "trusted evidence unless a verifier is supplied".
- **agent-readiness-v2 relevance:** `agent-readiness-v2/pure-tenant-farmer/stage-7-profit.md:20` notes no profitability floor in `scripts/check-reference-year.ts`; V1 is the other published evidence gate and has the analogous trust gap.

### M3 — Nightly determinism evidence is single-process and does not cover the audited invariants
- **Where:** `src/farmbench/validity/nightly-harness.ts#checkEndToEndExample:177-221` (two runs in one process at `:180-193`), `#runNightlyHarness:306-317` (driver `finalHash` equality in one process), `#buildNightlyArtifact:357-366`; `src/farmbench/validity/metamorphic.ts#METAMORPHIC_RELATIONS:169-230` (12 relations, none about hashing/call patterns/rulesets).
- **Symptom:** smoke harness (`examples:200`) passed and would not detect H1, the call-pattern phase-shift, or a standard/realism mix.
- **Doc context:** `lat.md/validity.md#Nightly harness` promises a reviewable artifact of randomized + driver evidence; `lat.md/validity-evidence.md#Coverage and methodology` ties checks to methodology.
- **Fix:** add metamorphic relations for callId/batch invariance and standard-flag hash neutrality; add a cross-process job (four `LANG`/`LC_ALL` values) comparing `canonicalHash`/`stateHash`/`scoreFarmRun`; assert `!report.blocked` only with `requireMinimums:true` at the 20,000-example gate.
- **agent-readiness-v2 relevance:** `agent-readiness-v2/integrated-two-enterprise-farmer/stage-7-profit-and-invariants.md:16` cites the same determinism/stream machinery as sufficient; this audit shows the *evidence harness* does not test comparability as broadly as the design claims.

### M4 — `runTick`'s set guard is opt-in via `expected`
- **Where:** `src/farmbench/engine/tick.ts#runTick:71-97` (`assertSameSystemSet` only at `:78-80` when `expected !== undefined`); production callers do pass it (`src/farmbench/engine/facade.ts:260-262,277-283`; `src/farmbench/runner/dispatcher.ts:342`; `src/farmbench/runner/phase-advance.ts:105`).
- **Symptom:** no observed divergence, but a direct caller supplying custom systems without `expected` gets only order/duplicate checks (`tick.ts:121-140`), not completeness — a silent subset could change physics.
- **Doc conflict:** `lat.md/simulation.md#Tick ordering` / `lat.md/architecture.md#Rulesets and comparability` state `runTick` rejects divergent sets (unqualified).
- **Fix:** make `expected` required, or default it to `standardSystemNames({})`; preserve `validate:false` only for the documented Night-close cadence.
- **agent-readiness-v2 relevance:** `agent-readiness-v2/integrated-two-enterprise-farmer/stage-5-work-order-interaction.md:37` describes a same-set behavioral change (moving `trafficable` writes) that set guards would not catch; golden fixtures remain the complementary tripwire.

## Low

### L1 — Stale published claims after concurrent fixture regeneration
- **Where:** `lat.md/validity-evidence.md#Baselines:11` still says the shipped script is "profitable on one of the three seeds" while the same line says all three are unprofitable; `agent-readiness-v2/README.md:21`, `crops-only-farmer/stage-7-profit.md:20`, `solo-diy-farmer/stage-7-profit.md:11-12`, `pure-tenant-farmer/stage-7-profit.md:20` quote opening NAV 27,486,000¢ / seed-1 profit −5,549,834¢; current baseline is 26,586,000¢ / −5,634,594¢ and `src/farmbench/runner/scripted.ts:570-594` **does** dry + `scheduleHaul`.
- **Symptom:** documentation drift, not a runtime divergence. Probe confirmed current driver hashes equal current fixtures for seeds 1/2/3.
- **Fix:** update those statements to the regenerated baseline and current driver; keep golden-update trailer / CHANGELOG comparability discipline (`README.md:50`). Do not regenerate fixtures to hide a divergence.
- **agent-readiness-v2 relevance:** direct — the v2 README and four scenario docs need a re-check pass; the grain-sale "absent from tree" claim is now false.

### L2 — `canonicalHash` throws a raw `TypeError` on nested `undefined`
- **Where:** `src/farmbench/core/canonical.ts#encode:89-93`; dispatcher mitigation at `src/farmbench/runner/dispatcher.ts#stripUndefinedValues:659-674` used by `#idempotencyKey:699-707`.
- **Symptom (reproduced as fixed):** `invokeTool(session,'manage_forage',{action:'budget',targetHeadDays:undefined})` now returns `VALIDATION_ERROR`; `agent-readiness-v2/forage-hay-enterprise-farmer/stage-1-orientation.md:21` and `large-crew-multi-foreman-farmer/stage-5-task-lifecycle.md:20` recorded a thrown `Canonical JSON does not allow values of type undefined`. Dispatcher mtime 06:17 postdates those docs — **fixed since v2**, so this is low severity / doc drift. Other direct `canonicalHash` callers still receive a raw TypeError.
- **Fix:** define one behavior in `canonicalHash` (serialize `undefined` as `null`, or throw a typed `FarmBenchValidationError`); keep dispatcher stripping as defense in depth.
- **agent-readiness-v2 relevance:** F/N findings above are resolved in current tree; update those docs.

### L3 — Over-budget batching shifts intermediate phase
- **Where:** `src/farmbench/runner/dispatcher.ts#invokeBatch:1359-1366` (one round per batch) vs `#invokeTool:716-738` (one round per call); `closePhaseAtRoundLimit` at `:727`/`:1364-1366`.
- **Symptom (reproduced):** after 8 reads, individual calls reached `0:1:evening:2` while one batch stayed `0:1:morning:0`; both converged to `7e64e12ff6f84a…` after a common `end_day`. **Needs runtime confirmation** for sequences where a phase-gated mutation follows the round limit.
- **Fix:** document per-batch round charging in `lat.md/tools.md#Dispatcher sessions` / `lat.md/providers.md#Session loop`, or charge a round per call inside `invokeBatch` if phase-position invariance is required.
- **agent-readiness-v2 relevance:** none directly; complements F3-style prompt/round-budget guidance (`agent-readiness-v2/chicken-farmer/stage-1-orientation.md:27`).

## What held (positive controls)

- **Stream isolation (GUARDED):** 79 seed-addressed BLAKE2b streams; 500 weather draws left the market hash `ba9d7587…` and `uniform('1','markets',…)=0.20223805469665013` unchanged; `tests/unit/rng-isolation.test.ts` agrees.
- **Canonical hashing baseline (stable portion):** key-order variant hash `256fd8ac…`; catalog hash `34a211f2…`; 1,460/1,460 golden shard hashes reproduced; four processes/locales produced identical hashes.
- **Call-pattern invariance (final state):** three callId/batch variants all reached `bca68f3e…` / profit −38,193¢, zero harness errors; over-budget variants also converged after `end_day`.
- **System order (GUARDED):** missing/extra/duplicate/out-of-order systems each threw as designed.
- **Season seeds (GUARDED):** `effectiveSeedFor` is a pure deterministic derivation; `assertCommonSeasonSeedSet` rejects reseed/reorder; harness `seedSetHash a36b7122…` reproducible.
- **Reference baseline:** `runScriptedFarmYear` hashes for seeds 1/2/3 matched the current `docs/reference/scripted-year-baseline.json` exactly; `bun test tests/golden`, `bun run golden`, `bun run reference:check` passed.
- **Metamorphic / gates:** 12/12 relations pass with full coverage; all nine gates fail closed on empty evidence.

## Validation note

`lat check` could not be executed: the `lat` binary is not on PATH and the `lat_check` wrapper returned only `Check failed`. This audit made no `lat.md` changes, so no graph validation was required for the deliverables; see `agent-readiness/implementation-status.md:190` for the same pre-existing limitation.
