# Findings and fixes

Severity-ranked findings for `prompts/extra-prompts/integrity/01-failfast-invariant-farmer.md`, re-derived from the current tree on 2026-12-29.

Methods: `source-verified` (caller chains), `runtime-probed` (seed-1 probes P1–P8, see [verification.md](verification.md)), `committed-reference` (seed-1 year artifacts).

## F1 — High — Canonical envelope helpers are not the boundary contract

**Finding:** `src/farmbench/engine/state/canonical.ts#toCanonical`, `#parseCanonicalEnvelope`, `#encodeCanonical`, `#hashCanonical`, `#roundTripCanonical` have **zero production callers**. Their only consumers are `state/model-canonical.ts`, whose callers are `tests/property/engine/state-canonical.test.ts` (plus descriptive metadata in `validity/authority-map.ts:121,125,167`). Snapshot writes/reads use `core/canonical.ts#canonicalStringify` + `sha256HexUtf8` (`persistence/snapshot-storage.ts:72-90, 358-386`), not envelopes. Seed-1 probe P8 shows the helper round-trips, but P1/P2/P4 show no boundary uses it.

`lat.md/state-model.md#Canonical envelopes` itself says no production seam calls them and "do not read the persistence boundary as a typed-envelope exchange."

**Fix:** choose one contract and enforce it:
- Option A (retire): delete `engine/state/canonical.ts` and `model-canonical.ts` (and the property test), and update `lat.md/state-model.md#Canonical envelopes` + the prompt to describe the raw canonical JSON contract.
- Option B (wire): make `persistence/snapshot-storage.ts#writeSnapshotImpl`/`#parseSnapshotRow` and `persistence/run-manifest.ts` build/parse `CanonicalEnvelope` via `toCanonical`/`parseCanonicalEnvelope`.
- Add a test asserting whichever contract the persistence boundary actually calls.

## F2 — Medium — `runTick`'s full hub check is Night-only; post-scheduler systems are summary-checked until Night

**Finding:** `engine/facade.ts#endPhase` sets `validate = validateAlways || phase === 'night'` (lines 335-337); `engine/tick.ts#runTick` runs only `assertSummaryInvariants` on other phases (line 109) and `assertStateInvariants` when `validate` (line 122). Probe P3b: `runTick(corrupt, [], {validate:false})` passes a deep `weedSeedbank` violation; `runTick` with `createStandardSystems({})` throws only because `scheduler/index.ts:1601` calls the hub during the scheduler pass. Systems after `scheduler` (agronomy, livestock, apiary, aquaculture, machinery, labor, markets, supplyShocks, competitors, finance) are not hub-checked until the summary tier or Night close.

**Fix:**
- In `engine/tick.ts#runTick`, run `assertStateInvariants` after each `system.run` when `options.validate` is true (or introduce a `validateEverySystem` flag), and keep the summary tier for the fast path.
- Or document explicitly in `lat.md/simulation.md#Tick ordering` that the every-tick guarantee is provided by the scheduler's commit and the Night close, not by `runTick`.
- Add a regression test that corrupts a seam owned by a post-scheduler system and asserts the next tick rejects it.

## F3 — Medium — Read-only tool calls skip the hub when the state is unchanged

**Finding:** `runner/dispatcher.ts:1658` gates the hub on `!isReadOnlyTool(tool) || nextState !== session.run.state`. Probe P2 corrupts `finance.cashCents` in memory and calls `get_observation`: it returns `code: 'OK'` with 62 keys from the corrupt state. `end_phase` on the same state is rejected as `VALIDATION_ERROR / INVARIANT_VIOLATION`, so mutating commits are safe.

**Fix:** in `runner/dispatcher.ts#invokeToolCore` (line 1658), run `assertStateInvariants(nextState)` on every tool result (cost is O(state) per call; if too expensive, validate at session entry and whenever a read returns a state that differs by identity or version). Add a probe/test that a read-only call on a corrupted session state is rejected.

## F4 — Medium — No persisted evidence records that the hub gated a year's mutations

**Finding:** no attempt manifest, run result or `docs/reference/scripted-year-baseline.json` row records invariant-check counts or verdicts. `stateInvariantVerdicts` has only game/dashboard callers (`_elysia/app/src/routes/runs.ts:942,1073`; `_elysia/app/src/sessions/observation.ts:9499`). The committed seed-1 reference year (`docs/reference/scripted-year-baseline.json`) completed at a loss with `harvestedCropLots: 0`; it proves the hub did not reject the year but does not record that it was consulted on every mutation.

**Fix:** add an `invariant` evidence block to the attempt manifest (`season/attempt.ts` / `runner/results.ts`) with `{ checks, failures, finalVerdictsOk }`, increment a counter in `dispatcher.ts:1660`, `tick.ts:122`, `scheduler/index.ts:1601` and `snapshot-storage.ts:378`, and run `stateInvariantVerdicts` on the terminal state at seal time.

## F5 — Low — `FARMBENCH_VALIDATE=always` is wired to the dashboard only

**Finding:** `settings.ts:212` reads the var and `_elysia/app/src/sessions/manager.ts:1816,1989` passes `validateAlways`; no CLI/season path passes it (`cli/commands/run.ts`, `season/attempt.ts`, `runner/scripted.ts`). `createRun` accepts `validateAlways` (`engine/facade.ts:104,229,289`), so the kernel supports it but benchmark operators cannot enable it. See F2.

**Fix:** thread `settings.validateAlways` into `createRun` in `cli/commands/run.ts` and `season/attempt.ts` (or add a CLI flag), and test that `FARMBENCH_VALIDATE=always` makes a mid-day corruption throw on the next tick.

## F6 — Low — Provider-visible alias tools are missing from schema-rollout reporting

**Finding:** Probe P7: `providerVisibleTools()` returns 533 entries while `TOOL_REGISTRY` (and hence `schemaRolloutReport()`/`toolSchemaStatus()`) has 526. The 7 aliases (`request_consultation`, `get_field_weather`, `get_planting_thermal_advice`, `get_rain_exposure`, `pause_spray`, `resume_spray`, `set_field_layout`) are not visible to schema rollout audits; `toolSchemaStatus` returns `unknown` for them.

**Fix:** in `runner/tool-validation.ts:21`, call `installSchemaRolloutTools(providerVisibleTools())` instead of `TOOL_REGISTRY` (or merge `ALIAS_TOOL_ENTRIES`), and update `schemaRolloutReport` to include aliases.

## F7 — Low — Invariant rejection is flattened into `VALIDATION_ERROR` without a domain verdict

**Finding:** `dispatcher.ts:1666-1677` returns `{ tool, reason: 'INVARIANT_VIOLATION', message }` under `code: 'VALIDATION_ERROR'`. The agent cannot distinguish a data/hub fault from bad arguments and does not receive the failing `domain` that `assertStateInvariants` already knows. The same information is available via `stateInvariantVerdicts` (P6).

**Fix:** compute `stateInvariantVerdicts(nextState)` in the catch branch and return `{ domain, verdicts }`; consider a dedicated canonical code (`INVARIANT_VIOLATION`) in `tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES` and `registry-types.ts#toolStatusForCode` so the status is `error`/`rejected` rather than generic validation.

## Verified passes (info)

- `assertStateInvariants` is a real, fail-fast gate at the tool commit (`dispatcher.ts:1660`), Night close (`facade.ts:337` + `tick.ts:122`), persisted read (`snapshot-storage.ts:378`), manifest verify (`run-manifest.ts:119`), effects commit (`effects.ts:117`), scheduler pass (`scheduler/index.ts:1601`), scenario build (`scenario.ts:825`), facade create/zone commit (`facade.ts:221,281,386`) and CLI verify (`cli/commands/verify-run.ts:28`).
- All 85 delegated domains run in each hub call (P6).
- Invalid inputs and corrupted states are rejected with no state commit (P2); tampered snapshots fail closed (P4); seed-1 day walk advances with changed hashes (P3).
- 0 permissive schemas among the 526 registered tools (P5).
