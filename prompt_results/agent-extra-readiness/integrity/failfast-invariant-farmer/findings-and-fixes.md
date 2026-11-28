# Findings and fixes — fail-fast invariant farmer

Severity order: High → Low. The previously reported tool-commit bypass is fixed and runtime-probed; remaining seams are documentation/runtime drift and conditional validation.

Evidence labels: **source-verified** = direct file/symbol read plus live-caller chain on current source; **runtime-probed** = fixed-seed `--seed 1` probe executed this session (see `evidence/probe-log.md`); **committed-artifact** = design contract from committed `lat.md`/`README.md`/source definitions.

---

## F1 — High: canonical envelope helpers have no live caller

**File/symbol:** `src/farmbench/engine/state/canonical.ts#toCanonical:17` / `#parseCanonicalEnvelope:35` / `#encodeCanonical:25` / `#hashCanonical:30` / `#roundTripCanonical:63`; `src/farmbench/engine/state/model-canonical.ts#toModelCanonical:49` / `#roundTripModel:73`

**Live-caller chain:** No callers outside their own modules. Runtime serialization uses `core/canonical.ts#canonicalStringify` at `snapshot-storage.ts:72,185,204,240,307,317,335`; validation uses `assertStateInvariants`.

**Evidence:** source-verified (full caller inventory) + committed-artifact (`lat.md/state-model.md#Canonical envelopes`).

**Impact:** The documented single boundary-envelope contract is not implemented; published helpers are dead code.

**Fix:** Make `toCanonical`/`parseCanonicalEnvelope` the committed envelope at `commitSessionPhase`/`parseSnapshotRow` (replacing parallel `canonicalStringify`), or rewrite `lat.md/state-model.md#Canonical envelopes` to the actual `canonicalStringify + sha256HexUtf8 + assertStateInvariants` contract and delete the unused wrappers.

---

## F2 — Medium: endPhase validation is conditional

**File/symbol:** `src/farmbench/engine/facade.ts#endPhase:303-309`

**Live-caller chain:** `dispatcher.advanceInteractivePhase` → `advanceSessionPhase` (`phase-advance.ts:98`) → `endPhase(run, systems, expectedSystems)` without explicit `validate`, so non-Night phases fall back to `run.validateAlways===true || phase==='night'`.

**Evidence:** source-verified.

**Impact:** A violation introduced in a non-Night phase can persist across rounds unless `validateAlways` is set.

**Fix:** Default `validate` to true in `endPhase` (or set `validateAlways` for all `createRun` runs), reserving opt-out for explicit internal fast paths; add a seed-1 probe asserting the hub fires on a non-Night transition.

---

## F3 — Low: hub check skipped when state identity is unchanged

**File/symbol:** `src/farmbench/runner/dispatcher.ts#invokeToolCore:1511-1528`

**Live-caller chain:** `if (nextState !== session.run.state) { assertStateInvariants(nextState) ... }`; a handler that mutates in place and returns the same reference bypasses the check (read-only tools correctly return the same reference).

**Evidence:** source-verified.

**Impact:** A future in-place-mutating handler would escape the gate; today's immutable handlers do not.

**Fix:** Validate unconditionally for non-read-only tools (or always validate `session.run.state` after any tool named in the mutating set) and add a regression with an in-place handler.

---

## Now-fixed / verified-passing (not open findings)

- **Stale High (tool commits bypass hub) — fixed:** `dispatcher.ts:1511-1527` validates `nextState` and returns typed `INVARIANT_VIOLATION`; runtime-probed with corrupted cash.
- **Stale orientation concern — pass:** `buildObservation` and `input-schema-fallbacks` are live.
- **Stale delegated-validator concern — pass:** hub delegates are invoked from tick, effects, scheduler, facade, persisted read and now tool commit.

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | Canonical envelope helpers have no live callers |
| F2 | Medium | endPhase validation conditional on phase/flags |
| F3 | Low | Hub skipped when state identity unchanged |
