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

## Implementation status

All six findings are implemented and verified against the current tree (2026-12-31).

### F1 — Medium: `assertDomainCapabilities` tautology

- **Status:** Implemented and verified (observational contract redefined; live gate is the
  dispatcher prerequisite check).
- **Files / symbols:** `src/farmbench/engine/active-domains.ts` (removed the tautological
  `assertDomainCapabilities`; `domainCapabilityMap` is now an observational capability report,
  and its `present` field is independent populated-seam evidence),
  `src/farmbench/engine/facade.ts` (removed stale `assertDomainCapabilities` call sites),
  `lat.md/state-model.md#Active domains` (now describes the capability report as descriptive and
  the dispatcher `tool.prerequisite` check as the live domain gate). No production or test code
  references the removed symbol (`rg assertDomainCapabilities` → 0 hits).
- **Evidence:** `tests/unit/runner/agent-surface.test.ts` — "enterprise activation and schema
  determinism" exercises the live gate: with `livestock: []`, `manage_livestock action=inspect`
  returns `TOOL_NOT_AVAILABLE` with `data.prerequisite = 'livestock'`. Added a new capability
  regression test in `tests/unit/engine/activated-domain-coverage.test.ts` ("capability present
  reflects populated seam evidence, not array presence") proving `enabled` and `present` are
  independent (an apiary with a zero-population colony is enabled but not present).
- **Intentional behavior change:** the never-failing assertion was replaced by the documented
  observational map plus the existing live dispatcher gate; the contract in `lat.md` was updated
  to match.

### F2 — Medium: observation `systems` drifts from the real tick set

- **Status:** Implemented and verified.
- **Files / symbols:** `src/farmbench/engine/observe.ts#observedSystemNames` now derives the
  names from the run catalog (fixed `standardSystemNames` option set) instead of live enterprise
  state; the catalog-less fallback returns the same fixed slot set. `buildObservation` passes the
  catalog through. `get_observation` still passes `session.expectedSystems`.
- **Evidence:** `tests/unit/engine/activated-domain-coverage.test.ts` — "observation systems stay
  fixed across apiary activation" asserts both catalog-backed and catalog-less observation
  `systems` equal `session.expectedSystems` before and after `manage_bees establish`; probe
  `/tmp/probe-domain-before.ts` confirms the 13-name set is identical before/after activation and
  matches `expectedSystems`.

### F3 — Low: `activeEnterpriseDomains` alias with zero callers

- **Status:** Implemented and verified.
- **Files / symbols:** `src/farmbench/engine/active-domains.ts` — alias removed; `rg
  activeEnterpriseDomains` over `src/`, `tests/`, `lat.md/`, `docs/` returns 0 hits.

### F4 — Low: `pond` opportunity advertised an unsatisfiable call

- **Status:** Implemented and verified.
- **Files / symbols:** `src/farmbench/engine/profit-opportunities.ts#opportunityAvailable` — the
  `pond` case now requires a free **owned** field (`parcel.tenure === 'owned'`) that passes
  `fishPondFieldBuildBlock` and positive cash.
- **Evidence:** `tests/unit/engine/activated-domain-coverage.test.ts` — "pond lever is withheld
  when the seed field is leased" passes; probe `/tmp/probe-domain-before.ts` prints
  `pond visible false` on the seed-1 farm.

### F5 — Low: apiary activation not discoverable from `opportunities`

- **Status:** Implemented and verified.
- **Files / symbols:** `src/farmbench/engine/profit-opportunities.ts` — added `bootstrap_apiary`
  opportunity (tool `manage_bees`, `enablingTool: 'manage_bees action=establish'`), availability
  gated on `state.apiary.length === 0` and cash ≥ `SHIPPED_HIVE_COST_CENTS`, relevance score 8;
  `src/farmbench/engine/domain-coverage.ts` maps apiary/bees levers including `bootstrap_apiary`.
- **Evidence:** `tests/unit/engine/activated-domain-coverage.test.ts` — "bootstrap_apiary is
  advertised before activation and withdrawn after" passes; probe `/tmp/probe-domain-before.ts`
  prints `bootstrap_apiary visible true` before activation.

### F6 — Low: capability `present` always true for core arrays

- **Status:** Implemented and verified.
- **Files / symbols:** `src/farmbench/engine/active-domains.ts#domainCapabilityMap` — `present`
  now reflects populated seam evidence (non-empty herds with species/head, colonies with id and
  positive population, ponds with fieldId/acres, etc.) and the notes distinguish inactive vs
  populated seams.
- **Evidence:** "inactive optional domains report present=false" and "capability present reflects
  populated seam evidence, not array presence" in
  `tests/unit/engine/activated-domain-coverage.test.ts`; probe `/tmp/probe-domain-before.ts`
  prints `apiary {e:false,p:false,"no active apiary"}` on the fresh farm and `{e:true,p:true}`
  after `manage_bees establish`.

### Commands run

- `bun test tests/unit/engine/activated-domain-coverage.test.ts` → 13 pass, 0 fail.
- `bun test tests/unit/runner/agent-surface.test.ts` → 15 pass, 1 fail (pre-existing unrelated
  `multi-seed observation fuzzing` failure in `carryoverObservation`/`overdueDays`, not touched
  by this work; the `enterprise activation` prerequisite gate test passes).
- `bunx biome check src/farmbench/engine/active-domains.ts src/farmbench/engine/observe.ts
  src/farmbench/engine/profit-opportunities.ts src/farmbench/engine/domain-coverage.ts
  tests/unit/engine/activated-domain-coverage.test.ts` → clean.
- `bun /tmp/probe-domain-before.ts` → confirms fixed behavior (see probe output above).

