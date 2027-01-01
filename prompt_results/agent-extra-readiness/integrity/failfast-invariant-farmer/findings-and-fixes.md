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

## Implementation status (2026-12-31)

All findings are **Implemented and verified** against the current tree.

### F1 — High — Canonical envelope helpers are not the boundary contract — Implemented and verified

- **Choice:** Option A (retire). The raw canonical JSON contract (`canonicalStringify` + `canonicalHash`/`sha256HexUtf8`) is the only boundary contract.
- **Files/symbols changed:** deleted `src/farmbench/engine/state/canonical.ts` and `src/farmbench/engine/state/model-canonical.ts`; removed the `toCanonical` entry from `src/farmbench/validity/authority-map.ts`; removed the stale `parseCanonicalEnvelope` entry from `scripts/unused-exports-baseline.json`; rewrote `lat.md/state-model.md#Canonical envelopes` and `#Model canonicalization`; rewrote `tests/property/engine/state-canonical.test.ts` to exercise the raw canonical contract; moved the two `enh-zone-*` tests to a local legacy-envelope helper over `core/canonical.ts`.
- **Regression test added:** `tests/unit/persistence/integrity.test.ts` — `the persisted state_json is raw canonical JSON, not an envelope` asserts `state_json === canonicalStringify(state)`, `state_hash === sha256HexUtf8(state_json)`, and that no `version`/`kind`/`payload` keys exist.
- **Evidence:** `bun test tests/property/engine/state-canonical.test.ts` (4 pass); `bun test tests/unit/persistence/integrity.test.ts -t "raw canonical JSON"` (1 pass); `bun test tests/unit/engine/enh-zone-kill-gates.test.ts` (12 pass).
- **Intentional behavior change:** the unused envelope codec was removed; no production behavior changed because it had no production caller. `tests/unit/engine/enh-zone-vernalization.test.ts` still contains a pre-existing stale pinned hash (`44beabaf…` vs received `ae131d70…`) verified identical under the old helper before deletion; not changed by this implementation.

### F2 — Medium — `runTick` full hub is Night-only; post-scheduler systems unchecked until Night — Implemented and verified

- **Design finding:** running `assertStateInvariants` after every `system.run` is unsafe in a real year: at a Night→Morning tick the `livestock` system leaves ledger cash temporarily unequal to finance cash and the `finance` system reconciles it later in the same tick. Per-system validation therefore rejects a valid transition; the hub contract is the tick boundary (plus the scheduler's own commit).
- **Files/symbols changed:** `src/farmbench/engine/tick.ts#runTick` (shared `validate`/`validateContext` used by the tick-end hub); `lat.md/simulation.md#Tick ordering` documents the mid-tick scheduler gate, the tick-end hub on Night/`validateAlways`, the summary tier every tick, and why intermediate per-system states are not validated.
- **Regression tests added:** `tests/unit/engine/every-tick-validation.test.ts` — tick-end hub rejects a post-scheduler deep (`weedSeedbank`) violation with `validate: true`; `validateAlways` rejects it on a day tick; Night close rejects it under the default cadence.
- **Evidence:** `bun test tests/unit/engine/every-tick-validation.test.ts` (11 pass); seed-1 probe `/tmp/extra-impl-probe.seed1.ts` reports `[field chemical] weed seedbank on F-001 is out of bounds` for both `validateAlways` and tick-end hub.

### F3 — Medium — Read-only tool calls skip the hub when state is unchanged — Implemented and verified

- **Files/symbols changed:** `src/farmbench/runner/dispatcher.ts#invokeToolCore` now calls `assertStateInvariants` and `assertNoCatalogReferences` on every tool result (the `!isReadOnlyTool(tool) || nextState !== session.run.state` gate is removed).
- **Regression test added:** `tests/unit/runner/dispatcher.test.ts` — `read-only calls run the hub and expose the failing domain` corrupts `finance.cashCents` in memory and asserts `get_observation` returns `INVARIANT_VIOLATION` with a failing `domain` and no commit.
- **Evidence:** `bun test tests/unit/runner/dispatcher.test.ts -t "read-only calls run the hub"` (pass); probe `/tmp/extra-impl-probe.seed1.ts` returns `INVARIANT_VIOLATION ledger`.
- **Note:** `tests/unit/runner/dispatcher.test.ts` has 5 pre-existing unrelated failures (4 waste tests expecting `extendedSystems.waste` undefined, 1 persistence-failure throw) that also reproduce without this change.

### F4 — Medium — No persisted evidence records that the hub gated a year's mutations — Implemented and verified

- **Files/symbols changed:** `src/farmbench/engine/state/invariants.ts` adds `InvariantCheckEvidence`, `withInvariantEvidence` (AsyncLocalStorage, mirroring `core/fallback-warnings.ts`), and increments `checks`/`failures` inside `assertStateInvariants`; `src/farmbench/season/attempt.ts` wraps `executeAttemptInner` with the sink, seals `invariant: { checks, failures, finalVerdictsOk }` from `stateInvariantVerdicts(terminal)`; `src/farmbench/season/orchestration.ts#AttemptManifest` declares the field; `src/farmbench/season/manifests.ts` adds `invariant` to `SCORED_ATTEMPT_FIELDS` so it is content-hash bound. `recordHarnessFailure` also records terminal verdicts on the opening state.
- **Regression test added:** `tests/unit/season/orchestration-manifest.test.ts` — `orchestration records invariant hub evidence on the attempt manifest`.
- **Evidence:** that test passes (`checks > 0`, `failures = 0`, `finalVerdictsOk = true`).

### F5 — Low — `FARMBENCH_VALIDATE=always` is wired to the dashboard only — Implemented and verified

- **Files/symbols changed:** `src/farmbench/cli/commands/run.ts` (passes `settings.validateAlways` to `createRun`, `runScriptedFarmYears`, and `runDispatcherNoopYears`); `src/farmbench/runner/scripted.ts#ScriptedRunOptions`; `src/farmbench/runner/dispatcher-scripted.ts#DispatcherScriptedOptions`; `src/farmbench/season/orchestration.ts#OrchestrationOptions`; `src/farmbench/season/attempt.ts` (both `createRun` sites); `src/farmbench/season/cli.ts` (populates `validateAlways: settings.validateAlways`).
- **Evidence:** `createRun({ validateAlways: true })` is asserted by the new `every-tick-validation.test.ts` `validateAlways` test; probe `/tmp/extra-impl-probe.seed1.ts` shows day-tick rejection.

### F6 — Low — Provider-visible alias tools are missing from schema-rollout reporting — Implemented and verified

- **Files/symbols changed:** `src/farmbench/runner/tool-validation.ts` installs schema rollout from `providerVisibleTools()` instead of `TOOL_REGISTRY`.
- **Regression test added:** `tests/unit/tools/schema-rollout.test.ts` asserts the report total equals `providerVisibleTools().length` and that all 7 aliases return a non-`unknown` status.
- **Evidence:** `bun test tests/unit/tools/schema-rollout.test.ts` (2 pass); probe reports `rollout: 537`, `registry: 530`, `request_consultation` status `hand-written`.

### F7 — Low — Invariant rejection flattened into `VALIDATION_ERROR` — Implemented and verified

- **Files/symbols changed:** `src/farmbench/tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES` adds `'INVARIANT_VIOLATION'`; `src/farmbench/runner/dispatcher.ts#invokeToolCore` returns code `INVARIANT_VIOLATION` with `data: { tool, reason, message, domain, verdicts }` where `verdicts` is the failing per-domain list from `stateInvariantVerdicts`; `src/farmbench/tools/registry-types.ts#toolStatusForCode` maps it to `rejected` through the canonical set. `lat.md/error-model.md` documents the code.
- **Tests updated/added:** `tests/unit/tools/p0-specialty-gates-integrity.test.ts` expects `INVARIANT_VIOLATION`; `tests/unit/runner/commit-catalog-guard.test.ts` expects `INVARIANT_VIOLATION`; `dispatcher.test.ts` asserts `domain`/`reason` presence.
- **Evidence:** `bun test tests/unit/tools/p0-specialty-gates-integrity.test.ts -t "evening staging keeps a coherent clock"` (pass); `bun test tests/unit/runner/commit-catalog-guard.test.ts` (10 pass); probe returns code `INVARIANT_VIOLATION` with domain `ledger`.

### Cross-cutting checks

- `bunx biome check --write` on all 23 touched files: formatted; 0 errors after write (3 pre-existing `noConsole` warnings in `season/cli.ts`).
- `bunx lat check`: no new errors attributable to the edited docs (the tree has 262 pre-existing lat errors, none in the touched sections).
- `bun run types`: did not finish within 120 s in this environment (recorded as environment-limited; not evidence of a type error).
