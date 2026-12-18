# Findings and fixes

Severity-ranked findings from the fail-fast-invariant-farmer audit. Every finding cites a file/symbol pair with its live-caller chain (or notes the absence of one). No test or season simulation was run, per the runner brief.

## Summary

| Id | Severity | Title | Stage |
| --- | --- | --- | --- |
| HUB-01 | High | Season terminal state is scored, snapshotted and sealed without a final hub check | 5, 8 |
| HUB-02 | High | Full hub runs on one of four ticks per day; the `FARMBENCH_VALIDATE=always` mitigation is not wired into season/CLI runs | 3, 6 |
| HUB-03 | High | A hub failure at the tool boundary is attributed to the agent as `VALIDATION_ERROR`, is not a harness fault, and can block `end_phase` | 2, 7 |
| HUB-04 | Medium | The canonical-envelope codec is production-dead; the authority map claims it is live; `parseCanonicalEnvelope` does not validate payloads | 4 |
| HUB-05 | Medium | The persistence write boundary does not run the hub; phase-mode snapshots and terminal writes can persist unvalidated state | 5 |
| HUB-06 | Medium | `restoreRun` has no live caller; dashboard resume skips the catalog-reference and domain-capability guards | 5 |
| HUB-07 | Low | Several runner-side state rewrites happen outside the hub (market-rhythm stamp, scratchpad clear, delegation record, singular `applyEffect`) | 2, 3 |
| HUB-08 | Low | Notice stable-id dedup is env-gated and absent from the hub | 6 |
| HUB-09 | Low | `parsePersistedState` strict mode has no production caller | 5 |
| HUB-10 | Low | Grid truth restored on session resume skips the `checksumV2` verification that replay performs | 5 |

Counts: Critical 0, High 3, Medium 3, Low 4.

---

## HUB-01 — Season terminal state is scored, snapshotted and sealed without a final hub check

**Severity:** High
**Stages:** 5 (persisted read), 8 (evidence and settlement)

**Evidence chain**

- `executeAttemptInner` (`src/farmbench/season/attempt.ts`, :455) scores at :632: `const score = scoreFarmRun(openingState, session.run.state, farmOutcome);`
- It derives terminal settlement from the same state (:636-639), computes `stateHash` (:661), then writes the exact terminal snapshot at :739-743: `opened.store.writeSnapshot(attempt.runId, session.run.state, snapshotSessionGrid(session));`
- It then seals the manifest with that state (:764-769) and the archive (:770-773).
- `grep -n "assertStateInvariants" src/farmbench/season` returns nothing: no hub call exists anywhere in the season layer.
- The write side does not validate either: `RunStore.writeSnapshot` (`src/farmbench/persistence/run-store.ts`, :506-508) -> `writeSnapshotImpl` (`src/farmbench/persistence/snapshot-storage.ts`, :62-107) serializes and hashes but never runs the hub.
- Contrast the dashboard/CLI path: `RunStore.scoreRunAtStop` (`run-store.ts`, :412-451) re-reads the terminal snapshot through `readSnapshotImpl` -> `parseSnapshotRow` (`snapshot-storage.ts`, :338-360), which does run the hub before scoring.

**Why it matters**

The score that reaches the leaderboard is computed from an in-memory state that may never have passed the full hub. That is most likely for attempts that end mid-day (`round_budget`, `provider_failure`, `interrupted`, `context_overflow`, mid-day `agent_failure`), where the last mutation was a day-phase tick that only ran `assertSummaryInvariants` (`src/farmbench/engine/tick.ts`, :105-118; `src/farmbench/engine/state/invariants.ts`, :243-273). A `completed` attempt is safer because its last transition was the validated Night->Morning tick, but it too is scored before any final check. A structurally invalid terminal state can therefore be priced, hashed and archived as a ranked result.

**Fix**

1. In `executeAttemptInner`, immediately before `scoreFarmRun` (:632), call `assertStateInvariants(session.run.state)` inside a `try` and fail the attempt with a `HarnessError` (which `AttemptHarnessFailure` already carries) when it throws.
2. Repeat the check immediately before the terminal `writeSnapshot` at :739 (or add it to `writeSnapshotImpl`, see HUB-05).
3. In `attempt.ts`'s catch path, the best-effort snapshot at :799 should validate too; if it fails, keep the original failure but record the invariant error as an attempt warning.

**Acceptance check**

Static: `grep -n "assertStateInvariants" src/farmbench/season/attempt.ts` finds a call before :632 and before :739. Behavioural: a deliberately corrupted terminal state makes the attempt produce a `harness_error` manifest rather than a ranked score.

---

## HUB-02 — Full hub runs on one of four ticks per day; the `FARMBENCH_VALIDATE=always` mitigation is not wired into season/CLI runs

**Severity:** High
**Stages:** 3 (Night tick boundary), 6 (delegated validators)

**Evidence chain**

- `runTick` (`src/farmbench/engine/tick.ts`, :83-120) always runs `assertSummaryInvariants` (:109) but runs `assertStateInvariants` only when `options.validate` is true (:116-118).
- `endPhase` (`src/farmbench/engine/facade.ts`, :297-347) computes `validate` from the **pre-tick** clock: `run.validateAlways === true || run.state.clock.phase === 'night'` (:329-331). `runTick` advances the clock first (`tick.ts`, :98-101), so the tick that executes the Night systems is requested from `evening` and gets `validate: false`; the Night output is validated by the pre-check on the following `night` -> `morning` call (:332-335).
- That gives exactly one full-hub tick per day: 365 of 1,460 ticks in a 365-day season.
- `assertSummaryInvariants` (`src/farmbench/engine/state/invariants.ts`, :243-273) checks only schema version, cash/ledger equality, `finance.cashCents` safety, and four non-negative safe-integer counters. It does not call `assertClock` and delegates to no domain validator.
- `FARMBENCH_VALIDATE=always` is read by `loadSettings` (`src/farmbench/settings.ts`, :212), but `settings.validateAlways` is consumed only at `src/_elysia/app/src/sessions/manager.ts`, :1557 and :1730 (and exposed by `redact.ts`, :71). Season attempts call `createRun` without it (`src/farmbench/season/attempt.ts`, :476-485), as does the CLI persistence path (`src/farmbench/cli/commands/run.ts`, :124). `grep -rn validateAlways src/farmbench/season src/farmbench/cli` finds nothing.
- The docs state the cadence (`lat.md/simulation.md#Tick ordering`, :23; `lat.md/design-decisions.md#Comparability contracts`, :27) and the switch (`lat.md/public-api.md#Settings`, :41; `lat.md/cli-and-operations.md#Verification depth`, :71), but the switch does not reach the benchmark.

**Why it matters**

Between Night closes, a system that corrupts state outside the summary's four counters is not stopped at the boundary. It can be persisted (phase-mode snapshots, HUB-05) and only discovered later, at which point the run may be unresumable (read gate) or mislabelled as a round-budget/agent failure (HUB-03). The O(state) cost is real (`lat.md/validity.md`, :41 reports a Night grid tick around two seconds against a 50 ms budget), and `assertStandingReloadRoundTrip` (`src/farmbench/engine/state/invariants-standing-reload.ts`, :22-97) is a large part of it, since it serializes and re-parses the whole state on every hub call.

**Fix**

1. Decide validation from the phase that just completed, not the pre-tick phase. Simplest: in `endPhase`, after `runTick`, if the completed phase was `night`, validate the result (or have `runTick` return the completed phase and validate internally).
2. Thread `settings.validateAlways` into `createRun` in `season/attempt.ts` and `cli/commands/run.ts`, and default it to true for benchmark attempts; keep `false` as an explicit opt-out.
3. Make the hub affordable: move `assertStandingReloadRoundTrip` from `assertStateInvariants` (`invariants.ts`, :195) to `parseSnapshotRow`, where a reload actually occurs.
4. Add `assertClock` to `assertSummaryInvariants` so the cheap tier rejects day/phase/tick disagreement on every tick.

**Acceptance check**

Static: `facade.ts` validates the post-tick state when the completed phase is Night; `validateAlways` appears in `season/attempt.ts`; `assertStandingReloadRoundTrip` no longer appears in `invariants.ts`. Behavioural: a fault injected in a day-phase system is rejected on that tick with `FARMBENCH_VALIDATE=always`.

---

## HUB-03 — A hub failure at the tool boundary is attributed to the agent as `VALIDATION_ERROR`, is not a harness fault, and can block `end_phase`

**Severity:** High
**Stages:** 2 (tool commit boundary), 7 (fail-fast enforcement)

**Evidence chain**

- `invokeToolCore` (`src/farmbench/runner/dispatcher.ts`, :1084) runs the post-handler hub at :1618-1625 and on failure returns `rejectedToolEnvelope(session, 'VALIDATION_ERROR', { reason: 'INVARIANT_VIOLATION', ... }, { chargeRound: countRound })` (:1626-1639). No `harness: true` is set and `pushHarnessError` is not called.
- The handler-throw path just above (:1557-1574) uses `classifyToolError` (`src/farmbench/tools/tool-codes.ts`, :1017-1031), which maps an unexpected `TypeError`/`RangeError` to `HARNESS_ERROR` with `harness: true`, and calls `pushHarnessError` (:1559-1561).
- `runProviderDay` fails the attempt only when `session.harnessErrors.length > 0` (`src/farmbench/providers/session.ts`, :1358-1360).
- `end_phase` is not read-only (`src/farmbench/tools/registry/clock.ts`, :15-108; `isReadOnlyTool` at `src/farmbench/tools/registry-types.ts`, :131-134), so it is hub-checked at :1618 **before** the transition branch at :1651-1691. With an invalid state the call is rejected and the phase does not advance.
- Recovery calls are constrained: `advance_one_day` is phase `M/A/E` (`src/farmbench/tools/registry/labor.ts`, :867-877) and is special-cased before the handler at `dispatcher.ts:1453-1523`; `end_day` is reflection-only (:1427-1451). At Night, no advancing call remains.
- `closePhaseAtRoundLimit` (`dispatcher.ts`, :776-829) can still advance at the round limit, and its `advanceInteractivePhase` call throws on the Night pre-check; that throw is caught by `invokeBatch`'s caller and recorded as a harness fault (`providers/session.ts`, :1209-1213). If the day ends without that, `runProviderDay` returns `round_budget` (:1371).

**Why it matters**

The error model says a programming fault must fail the attempt (`lat.md/error-model.md`, :15; `lat.md/runner-internals.md#Failure evidence`, :77). Here an engine-produced invalid state is charged to the agent, the attempt keeps running, and the eventual failure can be labelled `round_budget` or `agent_failure`. The same class of failure one frame earlier would be `harness_error` with a same-seed replacement path (`src/farmbench/season/manager.ts#replaceHarnessFailedAttempt`). This is the difference between an honest harness failure and a misleading model failure on a leaderboard.

**Fix**

1. At `dispatcher.ts:1626`, treat the hub failure as a harness fault: `pushHarnessError(session, error, \`invariant:${name}\`)` and return `HARNESS_ERROR` with `harness: true` (or throw a `HarnessError` so `classifyToolError` owns the mapping).
2. Distinguish pre-existing from handler-produced invalidity: keep a `lastValidatedState` reference (set at every hub pass) and validate the input once; only blame the call if the input was valid.
3. Do not hub-check no-op phase-advance tools at :1618; instead validate inside the transition (HUB-02) so `end_phase` can always advance and the invariant failure aborts the attempt there.
4. Retain a bounded hub-failure record (subsystem, check, state hash) as harness evidence for the manifest.

**Acceptance check**

Static: the rejection at :1626 uses `HARNESS_ERROR` or throws `HarnessError`; a pre-call validity cache exists. Behavioural: an invalid session state makes `end_phase` fail the attempt as `harness_error`, not lock the phase.

---

## HUB-04 — The canonical-envelope codec is production-dead; the authority map claims it is live; `parseCanonicalEnvelope` does not validate payloads

**Severity:** Medium
**Stage:** 4 (canonical envelope construction)

**Evidence chain**

- `toCanonical` (`src/farmbench/engine/state/canonical.ts`, :18-23), `encodeCanonical` (:26-28), `hashCanonical` (:31-33), `parseCanonicalEnvelope` (:36-61) and `roundTripCanonical` (:64-68).
- The only consumer is `src/farmbench/engine/state/model-canonical.ts` (:49-77), and `grep -rn "model-canonical" src/` finds no importer. `grep -rn "state/canonical" src/` finds none either.
- `lat.md/state-model.md#Canonical envelopes` (:21) states: "no production seam currently calls them. They remain opt-in helpers." `#Model canonicalization` (:27) says their only callers are property tests.
- `src/farmbench/validity/authority-map.ts` (:120-127) nevertheless classifies `toCanonical` as `advisory-with-caller` with the rationale "Called internally by encodeCanonical, hashCanonical, and toModelCanonical for canonical persistence and digests", and includes it in `VERIFIED_LIVE_ENGINE_CALLS` (:161-169).
- The real boundary is `canonicalStringify` + `sha256HexUtf8` (`src/farmbench/persistence/snapshot-storage.ts`, :72-73) and `parseSnapshotRow` (:338-360), not an envelope.

**Why it matters**

A documented boundary helper with no caller is a defect per the audit rule, and the authority map asserts the opposite of the state-model doc. Worse, `parseCanonicalEnvelope` would not protect a boundary even if wired: it validates only `version`, `kind` and payload presence (:39-60), leaving the payload opaque.

**Fix**

- Correct `authority-map.ts`: reclassify `toCanonical` as `advisory-no-caller` with the true rationale, or remove the entry and the `VERIFIED_LIVE_ENGINE_CALLS` membership.
- Either delete `state/canonical.ts`/`state/model-canonical.ts` or give the envelope a real boundary caller with a payload validator (which would change stored artifact shape and require a migration).
- Until then, make `state-model.md` the single description of the opt-in status and do not describe persistence as an envelope exchange.

**Acceptance check**

`authorityLivenessReport()` (`authority-map.ts`, :185) no longer lists `toCanonical` as verified live unless an import chain from a production module exists.

---

## HUB-05 — The persistence write boundary does not run the hub; phase-mode snapshots and terminal writes can persist unvalidated state

**Severity:** Medium
**Stage:** 5 (persisted read boundary)

**Evidence chain**

- `writeSnapshotImpl` (`src/farmbench/persistence/snapshot-storage.ts`, :62-107) serializes, hashes, dedupes and inserts; it never calls `assertStateInvariants`.
- `commitPhaseImpl` (`src/farmbench/persistence/run-store.ts`, :1275-1307) decides `takeSnapshot` by mode/phase and calls `writeSnapshotImpl` inside one transaction.
- Callers: `commitSessionPhase` (`src/farmbench/runner/session-commit.ts`, :77-109) from `advanceSessionPhase` on every phase; the season terminal write (`season/attempt.ts`, :739-743); dashboard `finalize` (`_elysia/app/src/sessions/manager.ts`, :1162); CLI `persistScoredRun` (`cli/commands/run.ts`, :138, :144-151).
- Snapshot mode is `'phase'` by default (`run-store.ts`, :308) and explicitly for dashboard sessions (`manager.ts`, :1371-1372, :1512-1513), so day-phase commits (summary-checked only) are persisted.
- The read side does validate (`parseSnapshotRow`, `snapshot-storage.ts`, :338-360), which is the documented design (`lat.md/persistence.md`, :9).

**Why it matters**

The read gate turns a bad state into an unreadable run. That is fail-fast, but at the wrong end: the state is already durable, the archive may be sealed (HUB-01), and the operator loses the run. For phase-mode sessions this happens on ordinary day phases.

**Fix**

- Call `assertStateInvariants(state)` at the top of `writeSnapshotImpl` (cheap relative to the SQLite write in the Nightly case; the hub's cost issue is HUB-02). On failure throw a `HarnessError` so `commitPhaseImpl` rolls back its transaction.
- Alternatively validate in `commitSessionPhase` before `store.commitPhase` and in the terminal-write sites, keeping the storage primitive mechanical.
- If write-side validation is rejected for performance, persist a `validatedAtTick`/`validatedTier` column and refuse to seal a manifest from an unvalidated terminal snapshot.

**Acceptance check**

A snapshot write from an invalid state throws and leaves no row; `grep -n assertStateInvariants src/farmbench/persistence/snapshot-storage.ts` finds a call in `writeSnapshotImpl`.

---

## HUB-06 — `restoreRun` has no live caller; dashboard resume skips the catalog-reference and domain-capability guards

**Severity:** Medium
**Stage:** 5 (persisted read boundary)

**Evidence chain**

- `restoreRun` (`src/farmbench/engine/facade.ts`, :260-288) runs `assertNoCatalogReferences`, `migrateLegacySoilState`, `assertStateInvariants`, `assertNoCatalogReferences` again and `assertDomainCapabilities`. It is exported (`src/farmbench/api-manifest.json`, :910) but `grep -rn "restoreRun(" src/` finds only its definition.
- `HumanSession.restore` (`src/_elysia/app/src/sessions/manager.ts`, :1681-1732) instead reads `readLatestSnapshot` (:1692-1697, hub-validated), checks the catalog hash (:1708-1713), and constructs `FarmRun` directly (:1725-1732). `assertNoCatalogReferences` and `assertDomainCapabilities` are not called.
- `applyFieldZones` (`facade.ts`, :355-386) is the other hub+catalog+capability facade boundary with no caller; the zone tool path goes through the dispatcher instead (`src/farmbench/tools/registry/advanced-systems.ts`, :2743).

**Why it matters**

The hub still runs via the snapshot read, so this is not a hub bypass. But the documented, guarded restore entry point is dead, and the live resume path omits the capability check that `lat.md/state-model.md#Active domains` (:41-45) describes as the guard keeping a tool from operating on an enterprise whose state seam was never populated. A hand-built `FarmRun` also skips the deep-isolation comment in `lat.md/design-decisions.md#Immutable state` (:35).

**Fix**

- Replace the manual `FarmRun` construction in `manager.ts` with `await restoreRun({ state: latestState, seed, catalogHash, catalog, ... })`, or add the two missing guards inline.
- Either wire `applyFieldZones` into the zone tool path (as the documented atomic writer) or remove it from the facade and update `lat.md`.

**Acceptance check**

`grep -rn "restoreRun(" src/` finds a production caller; the dashboard resume path runs `assertDomainCapabilities`.

---

## HUB-07 — Several runner-side state rewrites happen outside the hub

**Severity:** Low
**Stage:** 2, 3

**Evidence chain**

- `createSession` (`src/farmbench/runner/dispatcher.ts`, :409-507) stamps `enableMarketRhythm(run.state)` (`src/farmbench/engine/market-rhythm.ts`, :183-192) into a new state at :424-426 with no subsequent hub check. This is documented as an advisory seam (`lat.md/design-decisions.md#Immutable state`, :35).
- `clearRunScratchpad` (`src/farmbench/runner/phase-advance.ts`, :42-63) rewrites `memory.scratchpad` outside the hub at :127-131 (after every phase advance), :184-188 (reflection resolution) and :359-364 (sleep).
- `persistDelegationRecord` (`src/farmbench/runner/delegation.ts`, :199-218) is assigned directly to `session.run.state` at :328-329 with no hub check. Its manager `createDelegationManager` (:339-357) is exported through `src/farmbench/public/ops-runner.ts` (:27) but has no caller in `src/`.
- `applyEffect` (`src/farmbench/engine/effects.ts`, :119) is exported as a single unchecked mutation primitive; `applyEffects` (:106-117) is the checked wrapper and the only in-repo caller (:113).

**Why it matters**

These are bounded rewrites (a default seam, a string truncation, a bounded record list), and the next hub pass would catch gross corruption. But they are mutation boundaries that do not funnel through the hub, which is exactly the property under audit.

**Fix**

- Validate once after the `createSession` stamp (or move the stamp before `createRun`'s existing hub check).
- Call `assertStateInvariants` after `clearRunScratchpad` and after the delegation record write, or route them through a single `commitStateChecked` helper.
- Make `applyEffect` non-exported, or rename it `applyEffectUnchecked` to make the missing gate explicit.

**Acceptance check**

No assignment to `session.run.state` in `src/farmbench/runner` without a neighbouring hub call or a documented exemption.

---

## HUB-08 — Notice stable-id dedup is env-gated and absent from the hub

**Severity:** Low
**Stage:** 6 (delegated validators)

**Evidence chain**

- `assertNoticeStableIdReemission` (`src/farmbench/engine/state/invariants-notice-dedup.ts`, :55-78) and `noticeDedupReport` (:18-47).
- The only production caller is `runTick` under `FARMBENCH_VALIDATE_SUMMARY === '1'` (`src/farmbench/engine/tick.ts`, :17-19, :110-115).
- The hub checks exact notice-id uniqueness through `assertUniqueIds` (`src/farmbench/engine/state/invariants.ts`, :1394-1401), not suffixed twins.
- `lat.md/invariants.md` (:13) discloses the conditional.

**Why it matters**

A suffixed twin notice (`N-2` beside `N`) is a duplicate event record that passes the default gate. It affects evidence quality, not settlement arithmetic. The check is cheap and pure, so gating it behind an env var is unjustified.

**Fix**

Call `assertNoticeStableIdReemission` unconditionally in `runTick` (or in the hub), or at least default `FARMBENCH_VALIDATE_SUMMARY` on for benchmark attempts. The function is a read-only scan of bounded notices.

**Acceptance check**

`grep -n assertNoticeStableIdReemission src/farmbench/engine/tick.ts` shows an unconditional call, or the env check defaults to true.

---

## HUB-09 — `parsePersistedState` strict mode has no production caller

**Severity:** Low
**Stage:** 5 (persisted read boundary)

**Evidence chain**

- `parsePersistedState` (`src/farmbench/persistence/persisted-json.ts`, :100-188) accepts `{ strict?: boolean } | boolean` and, when strict, requires safe-integer clock fields and object elements (:157-186).
- Call sites (`grep -rn "parsePersistedState(" src/`): `snapshot-storage.ts:342`, `run-store.ts:1006`, `run-store.ts:1040`, `run-store.ts:1105`, `invariants-standing-reload.ts:23`. All pass one argument, so `strict` is always false.
- `lat.md/persistence.md` (:35) documents the optional strict mode.

**Why it matters**

A published option that nothing turns on is a dead seam. It is harmless because the hub is stronger, but it reads as protection that does not exist.

**Fix**

Use strict mode where the hub is not yet applied (migration backfills before `assertLegacyInvariants`) or delete the option and its documentation.

**Acceptance check**

`grep -rn "strict: true" src/farmbench/persistence src/farmbench/engine/state` finds a real caller, or the option is removed.

---

## HUB-10 — Grid truth restored on session resume skips the `checksumV2` verification that replay performs

**Severity:** Low
**Stage:** 5 (persisted read boundary)

**Evidence chain**

- `createSession` restores persisted grid records at `src/farmbench/runner/dispatcher.ts` :431-434: `restoreFieldGrid(record, seed, gridWorld)`.
- `readLatestGridSnapshots` (`src/farmbench/persistence/grid-snapshots.ts`, :86-114) verifies each record's `record_hash`, but not its `checksumV2`.
- `assertRestoredGridChecksum` (`grid-snapshots.ts`, :163-202) performs that verification and is only called from `restoreGridSnapshotsForReplay` (:228-267), which the replay CLI uses (`src/farmbench/cli/commands/replay.ts`, :356).
- FarmState's hub checks `gridQuality` (`src/farmbench/engine/state/invariants-extra.ts#assertGridQualityState`, called at `invariants.ts:231`) but not the live raster world, which lives outside `FarmState` in `session.gridWorld`.

**Why it matters**

The grid world is persisted truth the agent can act on through zone tools, and the resume path trusts the record contents once the row hash matches. The row hash protects against external tampering, but `checksumV2` protects against an internally inconsistent or buggy snapshot, and replay already treats it as required. It is outside the `FarmState` hub by design, so this is a completeness note for the persisted-read stage rather than a hub bypass.

**Fix**

Call `assertRestoredGridChecksum` after restoring each record in `createSession`, or route resume through `restoreGridSnapshotsForReplay` and hand the resulting world to the session.

**Acceptance check**

`grep -rn assertRestoredGridChecksum src/farmbench` finds the session restore path in addition to replay.

---

## Verified working (not findings)

To be explicit about what held up, these parts of the lens passed:

- One tick choke point: `runTick` is called only from `endPhase` (`src/farmbench/engine/facade.ts`, :340).
- Every mutating tool commit is hub-checked before commit (`src/farmbench/runner/dispatcher.ts`, :1618-1640), including paid `get_*` mutations (`get_advice`, `readOnly: false`).
- Every snapshot/opening/replay read goes through `parseSnapshotRow` -> hub (`src/farmbench/persistence/snapshot-storage.ts`, :338-360), and manifest verification runs the hub (`run-manifest.ts`, :107-124).
- The hub composes 81 distinct top-level checks (`src/farmbench/engine/state/invariants.ts`, :127-240), and every imported domain validator is invoked.
- Night settlement output is validated by the next advance's pre-check (`facade.ts`, :333).
- Effects and scheduler commits validate inside the tick (`effects.ts`, :115; `scheduler/index.ts`, :1578).
- No boundary turns an invariant failure into a logged notice.
