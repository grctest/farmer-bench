# Findings and fixes — fail-fast invariant hub funnel

Severity order: Critical → High → Medium → Low. No Critical finding was confirmed: the hub is live and aborts on real corruption, but three High findings break the documented "every mutation boundary" guarantee. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` probe that produced the observed result. Probe outputs are summarized in [README.md](README.md).

---

## F1 — High: dispatcher tool commits are not gated by the hub

**File/symbol:** `src/farmbench/runner/dispatcher.ts#invokeToolCore:881` — line 1308 calls `tool.invoke(...)`, line 1368 assigns `result.state` to `nextState`, line 1433 assigns `nextRun` to `session.run`. There is no `assertStateInvariants` reference anywhere in `dispatcher.ts`.

**Live-caller chain:** `invokeTool:803` → `invokeToolInternal:851` → `invokeToolCore:881` → `tool.invoke:1308` → `nextState:1368` → `session.run:1433`. Argument/phase guards (`hasValidArgShape:1148`, `validateToolArgs:1161`, phase gate 1001–1022) run *before* the handler but validate arguments and availability, not state.

**`--seed 1` probe:** instrumented hub counter — after `createRun` = 2; `get_observation` +0; `set_tillage_system` (`ok:true`, `OK`) **+0**; `record_farm_plan` (`ok:true`, `OK`) **+0**; `set_automation` (`ok:true`, `OK`) **+0**; `get_observation` again +0. `hubTotalAfterToolCommits: 3`. Only **6 of 108** tool files call `applyEffects` (`src/farmbench/engine/effects.ts#applyEffects:113` is the only tool-side hub call); the four successful mutations above are spread-based handlers with no hub call.

**Impact:** `lat.md/invariants.md#Invariant hub:9-11` ("the only entry point callers use") is false at the tool boundary. An agent can commit a state that violates invariants and receive `ok: true`; the violation is only discovered on the next tick (stage 7 probe).

**Fix:** (1) in `invokeToolCore`, after line 1368 and before line 1433, call `assertStateInvariants(nextState)` for successful, non-`dry_run` calls whose state changed; on throw, return a typed `INVARIANT_VIOLATION` rejection (F6) without touching `session.run`; (2) keep `applyEffects:113` as defense in depth; (3) add a regression probe asserting a mutating tool that returns an invalid `result.state` leaves `session.run.state` unchanged and returns `ok:false`.

---

## F2 — High: persisted reads accept hash-valid but domain-invalid state; the validating reader has no caller

**File/symbol:** `src/farmbench/persistence/persisted-json.ts#parsePersistedState:76-132` (shape checks only) and `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow:242-258` (hash check only). `src/farmbench/engine/facade.ts#restoreRun:195-219` calls the hub at line 210 but is exported only through barrels (`public/engine.ts:769`, `public/engine-core.ts:72`) and used in tests.

**Live-caller chain:** `readSnapshotImpl:269` / `readLatestSnapshotImpl:261` → `parseSnapshotRow:242` → `parsePersistedState:76` → `sha256HexUtf8(canonicalStringifyCached(state))` at 249–255. The run-store migrations at `run-store.ts:907,936,958` use the same shape-only parser. The only live hub-on-read path is the operator CLI `src/farmbench/cli/commands/verify-run.ts:28`.

**`--seed 1` probe:** a clone with only `finance.cashCents += 1` → `parsePersistedState` **accepted**; `parseSnapshotRow` with a recomputed matching `state_hash` **accepted**, `snapshotReadReturnsCorruptState: true`; `assertStateInvariants` and `restoreRun` both threw `TypeError: ledger cash must equal the finance cash balance`.

**Impact:** `lat.md/invariants.md:5`, `lat.md/simulation.md#Farm state and invariants:29`, and `lat.md/persistence-formats.md#Persisted JSON:19-23` claim fail-fast validation on persisted reads. An agent acting on a reloaded snapshot gets no hub check; only tamper (hash mismatch) is detected.

**Fix:** (1) call `assertStateInvariants(state)` inside `parseSnapshotRow` after the hash check and convert failures to `PersistedDataError('INVALID_PERSISTED_DATA', msg)`; apply the same at `run-store.ts:907,936,958`; (2) or route `readSnapshotImpl`/replay through `restoreRun` and delete the duplicate parser from the live path; (3) add a test that a row with a correct hash but a broken ledger cash invariant throws, and align the three lat.md claims with the implemented behavior.

---

## F3 — High: canonical envelopes are not used at commit or read

**File/symbol:** `src/farmbench/engine/state/canonical.ts#toCanonical:17`, `#encodeCanonical:25`, `#parseCanonicalEnvelope:35`, `#roundTripCanonical:63` have no production callers outside that module. The only cross-module callers are `src/farmbench/engine/state/model-canonical.ts:53,61,69,77` (model-level hashing).

**Live-caller chain for the actual commit/read hashes:** `facade.ts#snapshot:312` → `#stateHash:328-330` → `canonicalHashCached(state)`; `snapshot-storage.ts#parseSnapshotRow:249` → `sha256HexUtf8(canonicalStringifyCached(state))`; `run-manifest.ts:61,102` → `canonicalHash(state)`. None constructs or parses a `CanonicalEnvelope`.

**`--seed 1` probe:** `parseCanonicalEnvelope(rawState)` rejected with `TypeError`; `roundTripCanonical('FarmState', state)` worked; `stateHash(state) = 7952f8be…` while `hashCanonical('FarmState', state) = 3337dc43…` (`stateHashEqualsEnvelopedHash: false`).

**Impact:** `lat.md/state-model.md#Canonical envelopes:13-17` says state/score/evidence serialize through envelopes and that `parseCanonicalEnvelope` rejects mismatched kinds; that validator never sees a reloaded state. Kind/version framing is untested in production.

**Fix:** (1) if envelopes are authoritative, serialize with `encodeCanonical('FarmState', state)` and read via `parseCanonicalEnvelope` → `parsePersistedState` in `parseSnapshotRow`, with a migration for raw rows and a backlink from the commit/read helpers to `lat.md/state-model.md#Canonical envelopes`; (2) if they are intentionally model-only (current code), rewrite those four doc lines to say so and stop claiming reloaded state is envelope-validated; (3) add a seed-1 test pinning the chosen contract.

---

## F4 — Medium: per-tick hub validation is conditional; one tick system is the de facto gate

**File/symbol:** `src/farmbench/engine/tick.ts#runTick:58-61,94-96` defaults `validate` to true, but `src/farmbench/engine/facade.ts#endPhase:266-288` overrides it with `validate = validateAlways || clock.phase === 'night'` and passes `{validate}` at line 286. `src/farmbench/engine/scheduler/index.ts#runScheduler:682` calls `assertStateInvariants(next)` unconditionally.

**Live-caller chain:** `dispatcher.ts#advanceInteractivePhase:1421` → `phase-advance.ts#advanceSessionPhase:105` → `facade.ts#endPhase:232,281` → `tick.ts#runTick:72,94-96` (validate false for morning/afternoon/evening). `createStandardSystems` includes the scheduler whose `runScheduler:682` calls the hub each tick.

**`--seed 1` probe:** 1460 ticks; `phaseTicks` = morning 364, afternoon 365, evening 365, `end_day` 364; `phaseHubCalls` = morning 364, afternoon 365, evening 1828, `end_day` 0; total 2560. The `validateAlways` contrast produced 27 hub calls in 8 ticks.

**Impact:** `lat.md/simulation.md#Tick ordering:17` says `runTick` checks invariants; in normal play the check on interactive ticks comes only from the scheduler system. `createSession` accepts caller-supplied `systems` (`dispatcher.ts:360`), so a set without the scheduler removes all interactive-tick hub checks. The documented boundary guarantee is a system implementation detail.

**Fix:** (1) make `endPhase` validate every tick (`validate` defaults to true, or `advanceSessionPhase:105` passes `{validate:true}`), caching the pre/post check by state identity if O(state) cost matters; (2) retain `runScheduler:682` as defense in depth and document it as such; (3) add a minimal-system-set probe proving a morning-tick violation is rejected regardless of the scheduler's presence.

---

## F5 — Medium: `assertDomainCapabilities` is a parallel validator, not part of the hub

**File/symbol:** `src/farmbench/engine/active-domains.ts#assertDomainCapabilities` has production callers only at `src/farmbench/engine/facade.ts:155` (`createRun`), `:211` (`restoreRun`, no production caller), and `:271` (`endPhase`, only when `validate` is true). It is absent from `runTick`, `effects.ts#applyEffects:113`, `parsePersistedState`, and `runScheduler`.

**Live-caller chain:** `createRun` → hub at 154 + capability at 155; `endPhase:269-272` → hub + capability only on Night/`validateAlways`; `applyEffects:113` → hub only.

**`--seed 1` probe:** over 1460 ticks, `domainCallsTotal: 366` (1 creation + 365 Night pre-checks) versus `hubCallsTotal: 2560` — 2194 hub invocations ran without a capability check.

**Impact:** `lat.md/state-model.md#Active domains:35` says `assertDomainCapabilities` "fails if a dependent system runs without its domain", implying the same fail-fast coverage as the hub. A machinery or work-order mutation through `applyEffects` is revalidated without it.

**Fix:** (1) call `assertDomainCapabilities(state)` from `assertStateInvariants` (`invariants.ts:89-149`, after `assertAdvancedSystemsState`) so the single gate covers both, then remove the duplicate calls at `facade.ts:155,211,271`; (2) assert `capabilityCalls === hubCalls` in the counter probe after the fix; (3) update `lat.md/state-model.md#Active domains` to state the check lives in the hub.

---

## F6 — Medium: invariant failures escape `invokeTool` as uncaught `TypeError`, not a typed rejection

**File/symbol:** `src/farmbench/runner/dispatcher.ts#invokeToolCore:1307-1336` try/catch wraps only `tool.invoke`; the phase advance at line 1421 and sleep at line 1395 are outside it. `invokeToolInternal:851` calls `invokeToolCore` with no catch. `src/farmbench/tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES` has no invariant code.

**Live-caller chain:** `invokeTool:811` → `invokeToolInternal:851` → `invokeToolCore:1421` → `phase-advance.ts#advanceInteractivePhase:219` → `facade.ts#endPhase:270` → `invariants.ts#assertStateInvariants:89` → `assertLedger:697-711` throws.

**`--seed 1` probe:** with `finance.cashCents += 1`, `invokeTool(session, 'end_phase', {})` threw `TypeError: ledger cash must equal the finance cash balance` (`stepsUntilThrow: 0`); `validateAlways` produced the same throw before tick 0 advanced. No tool envelope, `error_code`, or `rejected` status was produced.

**Impact:** `lat.md/error-model.md#Validation boundaries:29-31` promises "explicit rejections, never partial state". The state is not committed, but the agent receives a thrown promise instead of an observable error code and the dispatcher records no transcript error for that call.

**Fix:** (1) add `INVARIANT_VIOLATION` to `CANONICAL_TOOL_ERROR_CODES` and map it to `rejected` in `registry-types.ts#toolStatusForCode`; (2) extend the `invokeToolCore` try/catch to cover phase advancement and sleep, returning `rejectedToolEnvelope(session, 'INVARIANT_VIOLATION', {tool, message, phase, tick})` with `session.run` unchanged; do not mark it `harness:true`; (3) update `lat.md/error-model.md#Tool result codes` and add a seed-1 test asserting `ok:false`, `code:'INVARIANT_VIOLATION'`, unchanged state.

---

## F7 — Medium: no agent-visible invariant status or gate tool

**File/symbol:** `src/farmbench/engine/observe.ts#buildObservation:667` and `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` (no integrity tool). `src/farmbench/cli.ts#runCli` help surface has `verify-run` but no invariant/validate command.

**`--seed 1` probe:** `observationKeyCount: 31`, `observationMentionsInvariant: []`; `toolCount: 408`, `toolsMentioningInvariant: []`; `farmbench --help` lists no gate command. The only agent-observable signal today is a thrown exception (F6).

**Impact:** an agent cannot tell that the hub exists, when it last ran, or what rejected its last commit, so the gate cannot inform decisions. `lat.md/invariants.md#Invariant hub` remains a source/docs-only contract.

**Fix:** (1) add a read-only `get_invariant_status` tool in `observabilityToolEntries` returning the hub name, last invocation phase/tick, last rejection, and a dry validation result; (2) add an `integrity` view to `buildObservation` with the same fields plus per-boundary counters from F1/F2; (3) add `farmbench check-invariants <dir>` reusing `cli/commands/verify-run.ts:28` so agent and operator surfaces agree.

---

## F8 — Low: fixed-seed scripted year aborts before producing reference evidence

**File/symbol / probe:** `bun run farmbench run --seed 1 --driver scripted_farm_year` → exit 1, `Canonical JSON does not allow values of type undefined`. The no-op driver on the same seed completes 1460 steps (`navCents: 20052656`, `finalHash: 21cf24d5…`). Documented at `lat.md/runner-scripts.md#Scripted farm driver:7-11` and `lat.md/validity-evidence.md#Baselines:7-11`.

**Impact:** adjacent to the lens but blocks regeneration of the published fixed-seed evidence that would otherwise show hub-gated settlement across a full season.

**Fix:** locate the `undefined` field on the scripted sale/storage path (`src/farmbench/runner/scripted.ts#runScriptedFarmYear`), make the payload canonical-JSON-safe, regenerate `docs/reference/scripted-year-baseline.json` via `bun run reference:year`, and verify with `bun run reference:check`.

---

## F9 — Low: "single entry point" is ten callers, so hub coverage cannot be asserted in one place

**File/symbol:** `src/farmbench/engine/state/invariants.ts#assertStateInvariants:89` is called from 10 production sites: `tick.ts:95`, `effects.ts:113`, `facade.ts:154,210,270`, `scenario.ts:460`, `scheduler/index.ts:682`, `cli/commands/verify-run.ts:28` (plus public barrel exports). This contradicts `lat.md/invariants.md#Invariant hub:9` ("the only entry point callers use").

**Impact:** boundary coverage depends on which of ten call sites a path happens to hit; the gaps documented in F1–F5 are a direct consequence. There is no single place to add instrumentation, counters, or a coverage assertion.

**Fix:** introduce one `commitValidatedState(state, boundary)` helper (or a wrapper module) that all ten sites call, carrying a `boundary: 'tick' | 'tool' | 'persisted-read' | 'verify'` tag; use the tag for the `integrity` view in F7 and for a CI assertion that every boundary fires at least once per seed-1 year.

---

## Verified working (non-findings)

- **Delegated validators are fully composed.** All 42 exported `assert*` validators in `invariants-*.ts` / `manure-invariants.ts` are called by `assertStateInvariants:89-149`; the seed-1 probe recorded `delegatedAdvancedCalls: 2560` for `hubCallsTotal: 2560` (ratio 1). The suspected "delegated validators unwired" seam is **not** present; the problem is where the hub itself is invoked.
- **The hub is not cosmetic.** A real ledger violation aborted the season before a new committed tick in both default and `validateAlways` runs (stage 7).
- **Night settlement is densely checked** — 1828 hub calls over 365 nights — and replay/hash tamper detection works via `PersistedDataError('STATE_HASH_MISMATCH')` (`snapshot-storage.ts:251-255`).
- **Input, phase, bankruptcy, prerequisite, and idempotency guards are live** in `invokeToolCore:888-1171`, matching `lat.md/tools.md#Dispatcher sessions` and `lat.md/error-model.md#Tool result codes`.
- **Determinism holds** for the no-op seed-1 year (1460 steps, stable hash/NAV) and for the instrumented persona year (tick 1460, no spurious rejection).

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | Dispatcher commits tool state with no hub call (4 successful seed-1 mutations, +0 hub each) |
| F2 | High | Hash-valid domain-invalid snapshot accepted by `parseSnapshotRow`; `restoreRun` has no production caller |
| F3 | High | Canonical envelope helpers have no commit/read caller; `stateHash` hashes raw state |
| F4 | Medium | `endPhase` validates only on Night; scheduler system is the de facto per-tick gate |
| F5 | Medium | `assertDomainCapabilities` runs 366 times vs 2560 hub calls; not part of the hub |
| F6 | Medium | Invariant violation throws uncaught `TypeError` from `invokeTool`, no typed rejection |
| F7 | Medium | No integrity status in the 31-key observation, 408 tools, or CLI help |
| F8 | Low | Scripted seed-1 year exits 1 with `Canonical JSON does not allow values of type undefined` |
| F9 | Low | Hub has 10 callers, contradicting the documented single-entry-point contract |
