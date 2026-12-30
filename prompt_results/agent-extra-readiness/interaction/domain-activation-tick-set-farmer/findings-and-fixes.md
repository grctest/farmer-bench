# Findings and fixes

Severity-ranked findings for `prompts/extra-prompts/interaction/01-domain-activation-tick-set-farmer.md`.
Evidence: source verification + fixed-seed (`"1"`) probes. Details of each probe are in
[probe-evidence.md](probe-evidence.md).

## F1 — Medium: `assertDomainCapabilities` is a tautology, not an enforcement gate

- **Evidence:** source + probe. `src/farmbench/engine/active-domains.ts#domainCapabilityMap`
  computes `enabled` and `present` from the same predicates (e.g. `enabled` =
  `state.apiary.length > 0`, `present` = `Array.isArray(state.apiary)`; manure/aquaculture use the
  identical expression). `assertDomainCapabilities` only throws when `enabled && !present`, which
  cannot occur on invariant-valid state. Probe B: every row `enabledImpliesPresent = true`, and
  `assertDomainCapabilities(base)` / `(grown)` both returned without throwing.
- **Live-caller chain:** `facade.ts:223 createRun`, `facade.ts:283 restoreRun`,
  `facade.ts:338 endPhase` (only when `validate` — night close or `validateAlways`),
  `facade.ts:388 applyFieldZones` (zero production callers). The per-tool commit boundary in
  `dispatcher.ts:1660-1665` does not call it. No test references it.
- **Why it matters:** a dependent system can run against an under-populated domain seam without
  this guard catching it, contradicting `lat.md/state-model.md#Active domains`.
- **Fix:** in `active-domains.ts#domainCapabilityMap`, derive `present` from independent domain
  evidence (e.g. every herd has a species and positive head, every colony has an id/population,
  every pond has a fieldId/acres) rather than `Array.isArray`. Or redefine
  `assertDomainCapabilities` to check the required shape of each active domain. Add a unit test
  that provokes a throw (there is none today). Optionally call it from the dispatcher after
  `assertStateInvariants(nextState)` at `dispatcher.ts:1660`.

## F2 — Medium: non-dispatcher observation `systems` drifts from the real tick set

- **Evidence:** source + probe. `src/farmbench/engine/observe.ts#observedSystemNames`
  (lines 5198-5211) rebuilds `StandardSystemOptions` from live state (`animals` only when
  `state.livestock.length > 0`, `apiary` only when `state.apiary.length > 0`, no `competitors`),
  and `buildObservation` uses it when `options.systemNames` is absent (line 6031). Probe A:
  bare `buildObservation(state).systems` before activation is
  `[climate, events, scheduler, agronomy, livestock, aquaculture, machinery, labor, markets, finance]`;
  after apiary activation it gains `apiary`; after ticks it gains `supplyShocks`. The real
  dispatched tick set is the fixed 13-name set including `apiary`, `supplyShocks` and
  `competitors`.
- **Live caller chain:** dashboard/play `runner/play.ts:176`, `_elysia` turn context
  `sessions/observation.ts:8542`, replay `routes/runs.ts:704`, `runner/delegation.ts:123`, and
  `validity/performance.ts:188` all call `buildObservation(state, ...)` without `systemNames`.
  The dispatcher's `get_observation` path does pass `session.expectedSystems`
  (`dispatcher.ts:1585`), so the agent-tool path is correct.
- **Fix:** replace `observedSystemNames(state)` with the same fixed list the facade assembles
  (or require `systemNames` through `ObservationOptions` from every caller); keep it domain
  independent. Add a test asserting the observation `systems` equals
  `createStandardSystems(defaultOptions).map(s => s.name)` for both a base and an apiary state.
  This aligns with `lat.md/simulation.md#Tick ordering`.

## F3 — Low: `activeEnterpriseDomains` is a published alias with zero callers

- **Evidence:** source. `src/farmbench/engine/active-domains.ts:38` exports
  `activeEnterpriseDomains = activeDomains`; `rg` finds no caller in `src/` or `tests/`, and it is
  not re-exported in any public barrel. `lat.md/state-model.md#Active domains` describes it as an
  alias "for older callers".
- **Fix:** delete the alias (and the doc sentence), or wire it into the public barrel if external
  callers are expected. A published helper with no live caller is a defect under this prompt.

## F4 — Low: the `pond` opportunity advertises a call the seed farm cannot satisfy

- **Evidence:** source + probe. `src/farmbench/engine/profit-opportunities.ts:615`
  `case 'pond'` returns true whenever `fields.length > 0 && cash > 0`, so
  `visibleProfitOpportunities` (seed 1) includes `{ id: "pond", tool: "build_fish_pond" }`.
  Probe A: `build_fish_pond { fieldId: "F-001", acres: 40 }` returns `FIELD_NOT_OWNED` because the
  seed parcel is `tenure: "leased"` (`state.land.parcels[0]`). (Tool metadata also labels
  `build_fish_pond` with `domain: "livestock"` at
  `src/farmbench/tools/registry/crop-animal-expansion.ts:499`, slightly obscuring its aquaculture
  effect.)
- **Fix:** gate the `pond` opportunity on an owned field (e.g. a parcel with `tenure === 'owned'`)
  or relabel the requirement text; do not advertise a tool that the state cannot satisfy.

## F5 — Low: apiary activation is not discoverable from `opportunities` before activation

- **Evidence:** source + probe. The `bees` lever is filtered out until an apiary exists
  (`profit-opportunities.ts:150,562`), and the opportunity table has bootstrap levers for
  `buy_livestock` and `buy_machine` but none for `manage_bees action=establish` or
  `build_fish_pond`. Probe D: before activation `get_observation.opportunities` has no apiary
  entry; after activation `{ id: "bees", tool: "manage_bees" }` appears near the top. The only
  pre-activation affordance is the tool name in `availableTools` (520 tools).
- **Fix:** add a `bootstrap_apiary` opportunity (tool `manage_bees`, `enablingTool:
  "manage_bees action=establish"`) available when `state.apiary.length === 0` and cash covers the
  hive cost, and gate the existing `bees` lever on activity as today.

## F6 — Low: capability `present` is always true for core arrays

- **Evidence:** source + probe. `domainCapabilityMap` sets `present: Array.isArray(state.apiary)`
  (also livestock/machinery/storage), which is true for the permanent core arrays even when
  empty; the probe reports `{ enabled: false, present: true, note: "no apiary state (legacy)" }` on
  a fresh farm. This undermines the documented distinction between intentionally absent state and
  misconfigured state (`lat.md/state-model.md#Active domains`).
- **Fix:** make `present` reflect the seam actually being populated (e.g. `length > 0` or
  `!== undefined` for optional seams) and update the `note` strings; this also unblocks F1.

## What works (for the record)

- `activeDomains` grows from real state on the live `manage_bees action=establish` path and is
  surfaced by `get_observation` (`domains`, `capabilities`).
- `standardSystemNames` / `createStandardSystems` are option-driven and return the same 13-name
  set before and after activation through the facade/dispatcher.
- `assertSameSystemSet` is invoked on real dispatcher tick runs via
  `advanceInteractivePhase` → `endPhase` → `runTick` and rejects drift.
- Seed-1 replays of the same activation sequence are byte-identical.

## Other observations

- `applyFieldZones` (`facade.ts:359`) is exported but has no production caller (tests only); it is
  the only other caller of `assertDomainCapabilities`.
- `bun test tests/unit/runner/agent-surface.test.ts` has 3 pre-existing failures (the
  `manage_livestock` prerequisite rejection is now `PHASE_NOT_ALLOWED` with
  `data.rawCode`, and `get_document` id `bait-lease` returns `VALIDATION_ERROR`). Not caused by
  this lens, but the enterprise-activation test does not exercise a live `manage_bees` call.
- A 365-day live dispatcher year was not run (seed-1 full-year tick bench ≈ 40 min); see
  [verification.md](verification.md).

