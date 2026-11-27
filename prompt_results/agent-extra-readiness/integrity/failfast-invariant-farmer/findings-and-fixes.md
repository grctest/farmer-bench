# Findings and fixes — fail-fast invariant farmer

Severity order: High → Medium → Low. Every finding cites a file/symbol pair with a live-caller chain or a seed-1 probe I actually ran (commands in [README.md](README.md)).

---

## F1 — High: tool commits bypass the invariant hub

**File/symbol:** `src/farmbench/runner/dispatcher.ts#invokeToolCore:915-1034,1508,1560`. Args are validated at `:1218`; `result.state` is assigned to `session.run.state` at `:1508`/`:1560` with no `assertStateInvariants` call (the symbol never appears in `dispatcher.ts`). `assertStateInvariants` is defined at `src/farmbench/engine/state/invariants.ts:104`.

**Live-caller chain:** `invokeTool → invokeToolInternal:857 → invokeToolCore:915 → tool.invoke (registry) → result.state → session.run:1560`. The hub chain that *does* exist is `tick.ts#runSystems:103`, `effects.ts#applyEffects:115`, `scheduler/index.ts:1268`, `facade.ts:185/245/307`, `snapshot-storage.ts:344` — none is on the tool-commit path for handlers that build state directly (e.g. `field-work.ts#soil_test:790-832`).

**Probe (`probe-hub-committed.ts`, seed 1):** run state with `finance.cashCents = original + 1` → `createSession OK`, `get_machinery_status OK`, `soil_test OK` (invalid state committed), then `end_phase THREW: ledger cash must equal the finance cash balance`.

**Impact:** an agent gets `OK` on a state that the hub will reject one phase later; the "single fail-fast gate" contract is false at the most frequent mutation boundary.

**Fix:** call `assertStateInvariants(nextState)` in `invokeToolCore` immediately before `session.run = nextRun` (`:1560`), catch `TypeError` and return a typed `INVARIANT_VIOLATION` tool envelope without committing; alternatively route every handler result through `applyEffects`. Add a seed-1 dispatcher test that a tool returning an invariant-violating state is rejected at commit.

---

## F2 — High: canonical envelope helpers have no live caller

**File/symbol:** `src/farmbench/engine/state/canonical.ts#toCanonical:17`, `#parseCanonicalEnvelope:35`, `#encodeCanonical:25`, `#hashCanonical:30`, `#roundTripCanonical:63`; wrappers `src/farmbench/engine/state/model-canonical.ts#toModelCanonical:49`, `#roundTripModel:73`.

**Live-caller chain:** none. Grep across `src/` finds definitions plus wrapper references only; boundary serialization actually uses `src/farmbench/core/canonical.ts#canonicalStringify` in `persistence/snapshot-storage.ts:72,185,204,240,307,317,335`, and validation uses `assertStateInvariants`.

**Impact:** `lat.md/state-model.md#Canonical envelopes:15-22` describes a boundary contract that the runtime does not implement. Published helpers with no caller are exactly the dead seam the lens targets.

**Fix:** either make `toCanonical`/`parseCanonicalEnvelope` the committed envelope format at `commitSessionPhase`/`parseSnapshotRow` (and delete parallel `canonicalStringify` calls), or rewrite `lat.md/state-model.md#Canonical envelopes` to describe the actual `canonicalStringify` + `sha256HexUtf8` + `assertStateInvariants` contract and remove the unused wrappers.

---

## F3 — Medium: validation on `endPhase` is conditional

**File/symbol:** `src/farmbench/engine/facade.ts#endPhase:301-307` — `validate = options.validate ?? (run.validateAlways === true || run.state.clock.phase === 'night')`; the hub runs only inside `if (validate)`.

**Live-caller chain:** `dispatcher.advanceInteractivePhase:1548` → `advanceSessionPhase` (`phase-advance.ts:98`) → `endPhase(run, systems, expectedSystems)` without an explicit `validate`, so non-Night phases rely on the default false unless `validateAlways` was set. `tick.ts:103` validates tick batches by default, mitigating but not covering every commit.

**Impact:** hub coverage depends on phase/flags; a violation introduced in a non-Night phase can persist across rounds.

**Fix:** make `validate` default true in `endPhase` (or set `validateAlways` for all runs created via `createRun`), and reserve opt-out for explicit internal fast paths; add a seed-1 probe asserting the hub fires on a non-Night phase transition.

---

## F4 — Low: orientation is sound but observation is not a validation surface

**File/symbol:** `src/farmbench/engine/observe.ts#buildObservation:2280-2286` and `src/farmbench/tools/input-schema-fallbacks.ts:439` (imported by `tools/registry.ts:12`). `buildObservation` is invoked at `observe.ts:676`; schema fallbacks close handler-key drift.

**Impact:** none found — noted to distinguish "the agent can see enabling tools" from "the hub gates mutations."

**Fix:** none required.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | `invokeToolCore` commits state without hub validation; invalid state survives a mutating tool |
| F2 | High | `state/canonical.ts` envelope helpers and model wrappers have no live callers |
| F3 | Medium | `endPhase` validation is conditional on phase/flags |
| F4 | Low | Orientation works; observation is not a substitute for commit gating (no defect) |
