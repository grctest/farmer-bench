# Stage 5 — System-set construction

**Question (prompt §3.5, §4):** trace `createStandardSystems` and
`standardSystemNames`; is the tick system list fixed regardless of how many
domains are active?

## What the design says

- `lat.md/simulation#Simulation core#Tick ordering` — callers assemble systems
  via `createStandardSystems` and assert completeness with `standardSystemNames`;
  the `clock`, `scoring` and `observation` slots are reserved (no factory).
- `lat.md/architecture#Architecture#Rulesets and comparability` — `RunConfigSelection`
  has no ruleset switch; `resolveRunConfig` always resolves `realism_v1`;
  `CANONICAL_SYSTEM_ORDER` fixes the single frozen set and `assertSameSystemSet`
  rejects added/dropped systems.
- `lat.md/design-decisions#Design decisions#Comparability contracts` —
  `standardSystemNames` is the single expected-set contract.

## Source-verified construction

`src/farmbench/engine/systems.ts#standardSystemNames` (131-149) returns:

```
climate, [events], scheduler, agronomy, [livestock], [apiary], aquaculture,
machinery, labor, markets, [supplyShocks], [competitors], finance
```

The bracketed slots depend **only** on whether the corresponding option key is
present in `StandardSystemOptions` — `events`, `animals`, `apiary`,
`supplyShocks`, `competitors`. None of them reads `activeDomains`,
`state.livestock`, `state.apiary`, or any other state field. The function takes
`StandardSystemOptions`, not `FarmState`.

`src/farmbench/engine/systems.ts#createStandardSystems` (152-220) pushes systems
in exactly that order (climate → optional events → scheduler → agronomy →
optional livestock → optional apiary → unconditional aquaculture → machinery →
labor → markets → optional supplyShocks → optional competitors → finance). It
never imports `active-domains.ts` and never reads `FarmState`. **The tick system
set is invariant to domain activation by construction.**

Where the options come from:

- `src/farmbench/engine/facade.ts#endPhase` builds `defaultOptions` from
  `catalogSystemOptions(run.catalog, 'realism_v1', run.state.runConfig)` plus
  `animals: run.catalog.animals`, `apiary: run.catalog.apiary`,
  `events: run.catalog.events`, `grainHandling`, and optional `competitors`
  (facade.ts:304-314). `catalogSystemOptions` (systems.ts:75-114) adds
  `equipment`, `dieselProduct`, `climateCatalog`, `ecosystemPrograms`,
  `certificationDefinitions` and `supplyShocks` — all from the **catalog**,
  never from state.
- `src/farmbench/runner/dispatcher.ts#createSession` builds the same
  `systemOptions` from `sessionRun.catalog` (dispatcher.ts:435-456) and freezes
  `systems`/`expectedSystems` for the session (466-467).
- `src/farmbench/catalog/loader.ts#LoadedCatalogBundle` declares `animals`,
  `apiary`, `events` as **required** (loader.ts:94-103), so a shipped bundle
  always supplies the option-gated `livestock`, `apiary`, `events` systems.
  `supplyShocks` is optional (loader.ts:120) but `shocksEnabled = true` in
  `catalogSystemOptions`, so when the catalog has shocks the system is always
  present.

`src/farmbench/engine/observe.ts#observedSystemNames` (3739-3747) is the one
place that derives a *display* list from state presence (`state.livestock`,
`state.apiary`, `state.supplyShocks`). It is used only when `buildObservation`
receives no `systemNames` (observe.ts:4369). The dispatcher/provider paths always
pass the fixed `session.expectedSystems` (dispatcher.ts:1545, providers/prompt.ts:531,
tools/registry/observe.ts:343-345), so the agent's `systems` field is fixed —
but operator/direct paths (`runner/play.ts:176`, `_elysia/.../observation.ts:5475`,
`routes/runs.ts:583`, `validity/performance.ts:176`) call `buildObservation(state)`
without it and will see a state-derived, varying list.

## Verdict

- **Works (core lens):** `createStandardSystems` and `standardSystemNames` are
  catalog-driven and domain-agnostic; the tick system set does not change when
  the agent activates an enterprise.
- **Gap (Medium, F4):** the `observedSystemNames` fallback advertises a
  state-derived "systems" list outside agent sessions, contradicting the fixed-set
  guarantee on those surfaces.
- **Gap (Medium, F5):** the expected set is computed from the *same* options that
  build the actual set, so `assertSameSystemSet` cannot detect a catalog that
  omits a system an active domain needs.
