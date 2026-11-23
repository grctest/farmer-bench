# Findings and fixes — atomic batch rollback

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe that produced the observed result. Probe values are summarized in [README.md](README.md) and the eight stage docs. No source, test, or `lat.md/` file was modified by this audit.

---

## F1 — High: a failed batch erases its own failure counts, so the 3-strike phase lock never engages on the batch path

**File/symbol:** `src/farmbench/runner/session-snapshot.ts#snapshotSessionMutable:85-86` copies `failureCounts` and `lockedCalls`; `#restoreSessionMutable:122-123` replaces both with the pre-batch copies. `src/farmbench/runner/dispatcher.ts#invokeToolCore:1437-1445` increments `failureCounts` and adds `lockedCalls` at the third strike; `#invokeBatch:1527-1535` calls `restoreSessionMutable` on the first failed envelope.

**Live-caller chain:** `providers/session.ts#runProviderDay:821` → `dispatcher.ts#invokeBatch:1508` (snapshot) → `#invokeToolInternal:828-869` → `#invokeToolCore:881` (strike bookkeeping at `:1439-1441`) → `#invokeBatch:1528` (restore) → `session-snapshot.ts#restoreSessionMutable:122-123`. The same batch path is used by `runner/play.ts#submitPlayCalls:97` and `season/human-baseline.ts:223`.

**`--seed 1` probe:** `bun /tmp/opencode/probe-09-strike.ts` — three consecutive failing batches returned `UNKNOWN_TOOL` three times with `failureCounts: {}` and `lockedCalls: []` after each (rounds 1,2,3); the contrast with three plain `invokeTool` calls returned `UNKNOWN_TOOL, UNKNOWN_TOOL, LIMIT_REACHED` with `lockedCalls: ['no_such_tool_09:{}']`.

**Impact:** `lat.md/testing-readiness.md#Guard coverage:11` lists 3-strike phase locks with `lockedUntilPhase` among the guards that hold, and `lat.md/tools.md#Dispatcher sessions` documents per-call limits. On the primary agent path (provider loop and human play) those limits are defeated: an agent can repeat any rejected call indefinitely, consuming one round per batch but never reaching the lock.

**Fix:** (1) make guard counters monotonic within a phase — remove `failureCounts`/`lockedCalls` from `SessionMutableSnapshot` (or stop restoring them in `restoreSessionMutable`), and (2) after `restoreSessionMutable` in `invokeBatch:1528`, reapply the failed call's bookkeeping using the same `failureKey` (`${name}:${argsText}`, `invokeToolCore:936`) and the third-strike rule at `:1440-1442`; (3) add a regression test that three failing batches return `LIMIT_REACHED` and populate `lockedCalls`.

---

## F2 — High: the batch returns `ok:true` envelopes for mutations it just rolled back, and provider telemetry records a completed round with no error code

**File/symbol:** `src/farmbench/runner/dispatcher.ts#invokeBatch:1518-1541` pushes each step's envelope before the failure is known, and `:1551-1569` returns those envelopes with only round/budget metadata refreshed via `#withCurrentRoundMetadata:193-215` — `stateHash`, `navCents`, `code`, and `data` are preserved. `src/farmbench/providers/session.ts:821` receives the results but only reads `phaseClosed` at `:917`; `errorCode` is set solely from prompt parsing at `:794-804`, then `status:'completed'` is emitted at `:878` and `errorCode` written to the transcript at `:904`.

**Live-caller chain:** `providers/session.ts:821` → `invokeBatch:1528` restore → results array (no `rolledBack` marker) → `notify` at `:878` / transcript at `:904`. Parallel path: `runner/play.ts#submitPlayCalls:97-109` writes `call.name=result.code` into history regardless of rollback.

**`--seed 1` probe:** `bun /tmp/opencode/probe-09-rollback.ts` scenario 1 — step 1 returned `ok:true` with `data.id: 'WO-002'` and step 2 `ok:true` with `data.resumeConditions: {min_soil_temp:99}`, while the post-restore state held only `WO-001` with `resumeConditions: null` (`ordersRestored: true`) and `envelopesHaveRolledBackMarker: false`. `bun /tmp/opencode/probe-09-full.ts` showed returned `stateHash` values `81979495…`/`5e7cb6b9…` versus final state hash `9a9a3687…`; replaying just those steps reproduced the stale hashes. Inline `skip.out` confirmed a later successful call is omitted from results entirely when an earlier step fails.

**Impact:** `lat.md/public-api.md#Tool envelopes:13-17` promises discriminated outcomes, but the discriminator describes the *step before rollback*, not the committed state. A text-only agent sees `OK` for work that does not exist and may plan the rest of the season around it; the attempt manifest records a clean completed round, so the rollback is undetectable in evidence.

**Fix:** (1) return a batch-level result `{ ok, failedIndex, rolledBack: true, results }` from `invokeBatch` and consume it at `providers/session.ts:821` and `runner/play.ts:97`; (2) stamp every returned envelope with `rolledBack: true` and recompute `stateHash`/`navCents` from the restored state (or mark them `stale: true`); (3) derive `errorCode` from the first failed envelope via `isFailedEnvelope` before `notify`/transcript so a failed batch is not a `completed` round; (4) append a `rolledBack` marker to play history.

---

## F3 — Medium: no public read exposes `GridTickSnapshot`, so raster rollback cannot be confirmed beyond an 8-hex checksum

**File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts#GridTickSnapshot:902-905` (chunks, dirty bits, checksum, thermal arrays); `src/farmbench/runner/session-commit.ts#snapshotSessionGrid:21-36` is called only by `#commitSessionPhase:79` and `season/attempt.ts:624,684` — never by a tool. `src/farmbench/tools/registry/observability.ts#getGridStatus:458-546` returns geometry, `liveGrid.checksum`, moisture means, paged cells, and `dirtyZones`, but no `GridTickSnapshot` fields.

**Live-caller chain:** `invokeTool` → `get_grid_status` → `liveGridSummary:419-456` (checksum + moisture only). The snapshot/restore mechanics run on `invokeBatch:1508/1528` → `session-snapshot.ts#cloneGridStore:55-63` → `#restoreSessionMutable:130-136`, with no read surface connecting them.

**`--seed 1` probe:** `bun /tmp/opencode/probe-09-grid.ts` — a direct grid tick changes the raster digest `003f5f0c…`→`e3bb0fda…` and the checksum `null`→`72709aeb`; in `intraBatchGrid`, the checksum was `72709aeb` before, during (after a successful `advance_one_day` whose envelope said day 3), and after the failed batch, while the final clock was day 2/ticks 4 and the raster digest was restored. `bun /tmp/opencode/probe-09-full.ts` confirmed the deep-clone restores deliberately corrupted `checksum`, `lodWarned`, and `thermalUnweighted[0]` values — none of which a tool can read.

**Impact:** `lat.md/spatial-realism.md#Grid snapshots:25-28` promises exact raster restore, but the agent has only a coarse checksum to confirm it; a dirty-bit or thermal-history residue would be invisible, and a checksum that does not change across a real day advance gives false assurance.

**Fix:** (1) add a `get_grid_snapshot` read tool in `tools/registry/observability.ts#observabilityToolEntries` returning a bounded `GridTickSnapshot` projection (fieldId, checksum, chunk count, dirty-chunk ranges, thermal-array digest); (2) add `thermalDigest` and `dirtyChunkDigest` to `get_grid_status.liveGrid`; (3) state in `lat.md/spatial-realism.md#Grid snapshots` that batch rollback uses `cloneGridStore` while persistence uses `snapshotSessionGrid`, and that both are now agent-observable.

---

## F4 — Medium: `harnessErrors` and rollup-cache telemetry are not captured, so a failed batch leaves diagnostic residue

**File/symbol:** `src/farmbench/runner/dispatcher.ts#ToolSession.harnessErrors:274` and `#pushHarnessError:871-878` (called from `#invokeToolInternal:1322` when `classifyToolError` reports a harness fault); `src/farmbench/runner/session-snapshot.ts#SessionMutableSnapshot:11-35` omits it, and `#restoreSessionMutable:102-149` clears only `session.gridWorld.rollupCache.entries` at `:136`. `src/farmbench/engine/spatial/parallel/rollup-cache.ts#RollupCache:36-43` also carries `version`, `hits`, `misses`, `bumps`, `lastBumpReason`, reported by `dispatcher.ts#sessionOperatorTelemetry:524-553`.

**Live-caller chain:** `invokeBatch:1508` snapshot → `invokeToolInternal:1322` → `pushHarnessError:871-878` → `appendHarnessFault` → `session.harnessErrors`; `invokeBatch:1528` restore leaves the appended fault in place. Telemetry chain: `sessionOperatorTelemetry:551` → `rollupCacheStats(globalRollupCache)` / world cache stats from a rolled-back step.

**`--seed 1` probe:** `bun /tmp/opencode/probe-09-rollback.ts` shows `harnessErrors: [0,0]` for clean rejections (no false positive), and the code path above is the cited evidence for the residue. Candidate malformed calls (`probe-09-grid.ts` `harnessCandidates`) were all rejected as domain/validation errors before reaching a throwing handler, so no live harness-fault trigger was found on the seed-1 path; the omission is structural.

**Impact:** `lat.md/runner-internals.md#Failure evidence:55-59` says harness faults are typed, bounded attempt evidence. A fault raised inside a rolled-back batch is retained and attributed to the attempt even though the state it describes never committed; rollup telemetry counts phantom memo work.

**Fix:** (1) add `harnessErrorsLength` to `SessionMutableSnapshot` and truncate `session.harnessErrors` in `restoreSessionMutable`; if faults must survive, tag them with `batchRolledBack: true`; (2) snapshot/restore the five `RollupCache` scalars alongside `entries.clear()`; (3) add a test that a harness fault inside a failed batch does not appear in attempt-level evidence unless explicitly labelled.

---

## F5 — Low: `isSuccessfulEnvelope`/`isFailedEnvelope` are published narrowing helpers with no production caller

**File/symbol:** `src/farmbench/runner/dispatcher.ts:346-357` defines both helpers; `src/farmbench/public/ops-runner.ts:60-61` re-exports them; `lat.md/public-api.md#Tool envelopes:17` documents them as the narrowing API.

**Caller chain:** a `src/**` search returns only the definitions and the barrel export; the sole call sites are `tests/unit/tools/boundary.test.ts:125-126`. No dispatcher, provider, play, or season code uses them.

**Impact:** an agent/integrator following `lat.md/public-api.md` adopts helpers that the production loops do not use, and the one place they would be genuinely useful — detecting the failed step in a batch result (F2) — instead relies on ad-hoc `ok` checks.

**Fix:** wire them into the F2 fix (`providers/session.ts` error-code derivation and `runner/play.ts` history annotation) and regenerate `src/farmbench/api-manifest.json`; otherwise remove the two exports and update the doc section.

---

## F6 — Low: by-reference `run` rollback relies on unenforced handler immutability

**File/symbol:** `src/farmbench/runner/session-snapshot.ts:71` stores `run: session.run` by reference and `:106` restores that reference; `src/farmbench/runner/dispatcher.ts#invokeToolCore:1308` passes `session.run.state` directly to `tool.invoke`, and `:1388` replaces the run with `{...session.run, state: nextState}` only after the handler returns.

**Live-caller chain:** `invokeBatch:1508` → `snapshotSessionMutable:71` → `invokeToolCore:1308,1388` → `restoreSessionMutable:106`. A `src/farmbench/tools/**` scan found no `state.<field> = ...` assignment, so current handlers are immutable.

**`--seed 1` probe:** `bun /tmp/opencode/probe-09-full.ts` — full state hash `9a9a3687…` unchanged across a failed batch (control replay changes it), confirming the seam currently holds for work-order carry-over fields. The risk is latent: if a handler mutates its `state` argument in place and returns the same object, the mutation is visible through `snapshot.run` and survives restore.

**Impact:** `lat.md/design-decisions.md#Immutable state:19-23` records immutability as a design decision, not an enforced contract; a single future in-place edit in a handler would silently break every batch rollback, including `resumeConditions` restoration.

**Fix:** dev-freeze state before handler invocation (`Object.freeze` recursively on `session.run.state` at `invokeToolCore:1308`) or capture `structuredClone(session.run.state)` in `snapshotSessionMutable` and assign it on restore; add a test asserting a handler that mutates its argument cannot leak state through a failed batch.

---

## F7 — Low: documentation overstates "every mutable seam" and omits the rollback evidence caveat

**File/symbol:** `lat.md/runner-internals.md#Session snapshots and perturbation:33-35` ("Batch rollback snapshots every mutable seam"), contrasted with `SessionMutableSnapshot` (`session-snapshot.ts:11-35`) which omits `harnessErrors`, rollup-cache scalars, `systems`, and `capacityResources`; `lat.md/tools.md#Dispatcher sessions:17` says batches run "transactionally with rollback" without noting that successful step envelopes are returned unchanged (F2).

**Caller/documentation chain:** `lat.md/agent-readiness.md#V2 re-analysis (current implemented state):13` lists "transactional batch state rollback" among closed guards; `lat.md/testing-readiness.md#Guard coverage:11` does the same. These anchors are what an agent or future auditor reads first.

**Impact:** a reader concludes rollback is total and observable, while F1–F6 show specific omissions and a stale-success envelope contract. The knowledge graph should be a snapshot of implemented behavior, not an aspirational claim.

**Fix:** revise `lat.md/runner-internals.md#Session snapshots and perturbation` to enumerate exactly the captured seams and the known residues (`harnessErrors`, rollup counters), and `lat.md/tools.md#Dispatcher sessions` to state that failed batches return per-step envelopes describing reverted state until F2 is fixed. Keep these as concise snapshots, not changelog entries.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | Failed batches restore `failureCounts`/`lockedCalls`, so 3 failing batches never reach `LIMIT_REACHED` |
| F2 | High | Rolled-back steps return `ok:true` with stale `stateHash`; provider records `completed` with no error code |
| F3 | Medium | `GridTickSnapshot` has no read tool; raster rollback visible only via a coarse, sometimes-static checksum |
| F4 | Medium | `harnessErrors` and rollup-cache counters are not snapshotted; failed batches leave telemetry residue |
| F5 | Low | Published `isSuccessfulEnvelope`/`isFailedEnvelope` have no production caller |
| F6 | Low | By-reference `run` rollback depends on unenforced handler immutability (currently holds) |
| F7 | Low | Docs claim "every mutable seam" and transactional rollback without the evidence caveats |
