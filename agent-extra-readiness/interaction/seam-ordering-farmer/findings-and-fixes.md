# Findings and fixes — seam ordering (producer before consumer)

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` probe that produced the observed result. Probe outputs are summarized in [README.md](README.md). No source file was modified by this audit.

---

## F1 — Critical: scheduler is ordered before its producer, so it consumes stale trafficability

**File/symbol:** `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER:18-35` — `'scheduler'` at line 22, `'agronomy'` at line 23. `src/farmbench/engine/systems.ts#standardSystemNames:124-141` (`:130-131`) and `#createStandardSystems:145-199` (scheduler pushed at `:153-161`, agronomy at `:162-168`) assemble the same inverted order.

**Live-caller chain:** `src/farmbench/runner/dispatcher.ts#createSession:414-415` (builds `session.systems` / `expectedSystems`) → `src/farmbench/runner/phase-advance.ts:105` (`endPhase(run, session.systems, session.expectedSystems)`) → `src/farmbench/engine/facade.ts#endPhase:232-289` (`runTick` at `:281-287`; default assembly at `:256`) → `src/farmbench/engine/tick.ts#runTick:72-98` (`validateSystemOrder` at `:82`, system loop at `:91-93`) → `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem:981-986` / `#runScheduler:245` before `src/farmbench/engine/agronomy.ts#createAgronomySystem:503-510`.

**`--seed 1` probe:** `probe-seam.ts` → `canonicalSchedulerIndex: 3`, `canonicalAgronomyIndex: 4`, `schedulerBeforeAgronomy: true`, `assembled: [climate, scheduler, agronomy, …]`. Flood case: `fieldBefore: true`, `trafficableAfterAgronomy: false`, `canonicalSchedulerSaw: true`, `canonicalOrderStatus: 'complete'`; applying the producer first yields `paused_weather` with `pausedReason: 'field not trafficable'`. Whole-year instrumented replay: 9 of 1460 ticks disagree (first at tick 228, day 58, morning, `true → false`).

**Impact:** the documented producer-before-consumer guarantee is false on every phase; work is performed on a field that became non-trafficable that tick, and paused work can be resumed on a field that just became trafficable. The behavior is deterministic, so replays pin the error.

**Fix:** (1) move `'agronomy'` before `'scheduler'` in `tick.ts#CANONICAL_SYSTEM_ORDER:22-23` and update the sync comment at `:5-6`; (2) swap `standardSystemNames` at `systems.ts:130-131` and the `createSchedulerSystem`/`createAgronomySystem` pushes at `:153-168`; (3) add a regression test (`runTick` with a flood-flipped field) asserting the scheduler pauses in the same tick; (4) treat as a comparability change per [F6]. A caller-side swap is not sufficient: `runTick` then throws `tick systems must follow canonical order; scheduler is out of order` (`tick.ts#validateSystemOrder:133-137`).

---

## F2 — High: the fixed-seed scripted year aborts at `snapshot`, blocking 365-day evidence

**File/symbol:** `src/farmbench/runner/scripted.ts#runScriptedFarmYears:782` — `const snap = snapshot(session.run);` after `scoreFarmRun` at `:781`; `src/farmbench/engine/facade.ts#snapshot:292-330` calls `canonicalHashCached`, whose encoder rejects `undefined` at `src/farmbench/core/canonical.ts#encode:90`.

**Live-caller chain:** `bun run farmbench run --seed 1 --driver scripted_farm_year` → `src/farmbench/cli.ts#runCli` → `src/farmbench/runner/scripted.ts#runScriptedFarmYear:811` → `runScriptedFarmYears:782` → `facade.ts#snapshot` → `canonical.ts#encode:90`.

**`--seed 1` probe:** two CLI runs exited 1 with `Canonical JSON does not allow values of type undefined`; direct `probe-scripted.ts` captured the stack `encode (canonical.ts:90)` ← `runScriptedFarmYears (scripted.ts:782)`. The no-op driver completes 1460 ticks with `finalHash 5be0f980…`, so the failure is specific to the scripted settlement path.

**Impact:** `README.md:5` and `lat.md/validity-evidence.md` point to the published reference year from this driver; it cannot be regenerated, so no fixed-seed evidence bundle carries same-tick ordering metrics.

**Fix:** locate the settled `undefined` field written by the scripted crop/layer settlement and omit it via conditional spread (`...(value === undefined ? {} : { key: value })`) before `snapshot` at `scripted.ts:782`; then regenerate `docs/reference/scripted-year-baseline.json` with `bun run reference:year` and verify `bun run reference:check`. Add a regression test that `runScriptedFarmYear('1')` returns a `finalHash` without throwing.

---

## F3 — High: the agent sees fresh trafficability but never the value the scheduler consumed

**File/symbol:** `src/farmbench/engine/observe.ts#buildObservation:667,676` publishes `fields[].trafficable` (30-key observation in the probe); `src/farmbench/tools/registry/observability.ts:161` and `src/farmbench/tools/registry/observe.ts#get_fields:278` expose it as a live read. Neither carries the consumer's vintage, and `src/farmbench/engine/scheduler/index.ts#runScheduler:383-399` pauses with a bare reason `'field not trafficable'` (`:392`).

**Live-caller chain:** `dispatcher.ts#invokeTool` → `src/farmbench/tools/registry/observe.ts#observeToolEntries:260` → `buildObservation:667` (also `runner/play.ts:67`, `runner/delegation.ts:126`, `validity/performance.ts:169`) — reports post-tick truth; versus `phase-advance.ts:105` → `facade.ts#endPhase:281` → `runTick:91-93` → `runScheduler:383-399` — consumed pre-tick truth.

**`--seed 1` probe:** `probe-tools.ts` → `get_fields.ok === true`, `get_field_status.ok === true`, both with `trafficable: true`; `probe-seam.ts.sameTickCase` → scheduler acted on `true` while agronomy wrote `false` in the same tick. No observation key or notice names the consumed value.

**Impact:** an agent cannot explain or predict a work-order completion/pause from what its tools report; the seam is undiagnosable through the public surface.

**Fix:** record the consumed value/tick on the work order or a bounded notice (e.g. `sawTrafficableAtTick`, `trafficableAtDispatch`) inside `runScheduler`'s trafficability branches (`index.ts:383-399,522-529,827-836,869-878`) and project it into `buildObservation`'s `workOrders` view; after F1 the observed and consumed values then coincide and the field becomes a genuine audit trail.

---

## F4 — Medium: design docs publish the inverted order and omit the dependency

**File/symbol:** `lat.md/simulation.md#Tick ordering:17` lists "scheduler, agronomy" as the canonical sequence; `lat.md/architecture.md#Rulesets and comparability:21-25` and `lat.md/design-decisions.md#Comparability contracts:13-17` require a fixed order for comparability but never identify a producer→consumer dependency; `lat.md/scheduler.md#Scheduling loop:31-35` describes the scheduler's gates without stating that `field.trafficable` is produced later in the tick.

**Live-caller chain (docs→code):** `lat.md/simulation.md#Tick ordering:17` → `[[src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER]]` → `[[src/farmbench/engine/tick.ts#runTick]]` → `[[src/farmbench/engine/systems.ts#createStandardSystems]]`, all confirmed live by the stage-2/3 probes.

**`--seed 1` probe:** the documented sequence matches the code exactly (`schedulerBeforeAgronomy: true`), so an agent following the docs would treat the inversion as intended and never suspect a stale read.

**Impact:** the guarantee under audit is absent from the documentation set; docs and code agree on the wrong behavior, so no agent can discover the contract from `lat.md/`.

**Fix:** rewrite `lat.md/simulation.md#Tick ordering:17` to state agronomy-before-scheduler and name the trafficability dependency; add one sentence to `lat.md/scheduler.md#Scheduling loop:31-35` that `runScheduler` must read the value written by that tick's `createAgronomySystem`; add the producer-before-consumer invariant to `lat.md/design-decisions.md#Comparability contracts`. (This audit did not modify `lat.md/`.)

---

## F5 — Medium: tool-level and scheduler trafficability reads use different vintages in one phase

**File/symbol:** tool reads — `src/farmbench/tools/registry/work-windows.ts:44` (`assessWorkWindow(state, field?.trafficable ?? true)`), `src/farmbench/tools/registry-work-order-planting.ts:198,893`, `src/farmbench/tools/registry-work-order-harvest.ts:70,296`; scheduler reads — `src/farmbench/engine/scheduler/index.ts:383-399,522-529,827-836,869-878`.

**Live-caller chain:** `dispatcher.ts#invokeTool` → `registry/work-windows.ts:44` / `registry/observe.ts#get_fields:278` (latest committed value) versus `dispatcher.ts#createSession:414` → `phase-advance.ts:105` → `endPhase:281` → `runTick:91-93` → `runScheduler` (previous-tick value). Both are real, reachable paths in the same phase.

**`--seed 1` probe:** `get_fields`/`get_field_status` returned `trafficable: true` while the instrumented tick showed the scheduler completing a till order that the same tick's agronomy flipped to `false`; the fresh-order counterfactual paused it.

**Impact:** an agent can be told by a read tool that a field is trafficable and still get a completion/pause based on the opposite value, with no reconciliation signal.

**Fix:** after F1 both paths read the same committed value; additionally add a cross-path consistency test that calls the work-window tool and `runScheduler` on the same post-tick state and asserts identical trafficability verdicts.

---

## F6 — Low (comparability blocker): golden hashes pin the stale-order run

**File/symbol:** `tests/golden/noop-run.test.ts` with fixtures `tests/golden/noop-run-hashes-001.json` … `-004.json`; `scripts/check-golden-updates.ts` enforces the trailer/changelog note; documented at `lat.md/testing.md#Golden runs:19-23` and `lat.md/design-decisions.md#Hash order:25-29`.

**Live-caller chain:** `package.json:scripts.check` → `bun run test` → `tests/golden/noop-run.test.ts` → committed hash fixtures; `scripts/check-golden-updates.ts` gates PR updates.

**`--seed 1` probe:** two CLI replays returned the same `finalHash 5be0f980…` at 1460 ticks, and the instrumented replay returned the same `8276a8c9…` twice — the wrong order is bit-identical and therefore hash-pinned. `bun run check` currently exits 1 on unrelated lint diagnostics (111 errors, no fixes applied), so the tree is already failing its aggregate gate before any ordering change.

**Impact:** implementing F1 changes run identity; until fixtures and changelog are updated the comparability gate will reject the corrected physics, tempting callers to revert the fix.

**Fix:** regenerate golden hashes with `bun run golden:update` (`scripts/generate_noop_golden.ts`) and the mandated `Golden-Update: true` trailer, add an Unreleased `CHANGELOG.md` bullet (`Comparability: changed — scheduler consumes same-tick agronomy trafficability`), and run `bun run golden` / `bun run reference:check` / `bun run check` after the tree stabilizes.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | `scheduler` precedes `agronomy` in canonical + assembled order; flood probe completes a till order on stale trafficability |
| F2 | High | Scripted `--seed 1` year aborts at `scripted.ts#snapshot` on canonical-JSON `undefined`; reference evidence cannot be regenerated |
| F3 | High | Observation/tools publish fresh trafficability but never the value the scheduler consumed |
| F4 | Medium | `lat.md/simulation.md#Tick ordering` documents the inverted order and omits the producer→consumer dependency |
| F5 | Medium | Tool-level trafficability reads and scheduler reads use different vintages within one phase |
| F6 | Low | Golden hashes pin the stale-order run; F1 is a comparability change needing golden/changelog update |
