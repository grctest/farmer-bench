# Stage 5 — System-set construction

Trace `createStandardSystems` and `standardSystemNames`: is the tick-system list fixed regardless of how many domains are active?

## What the design promises

`lat.md/simulation.md#Tick ordering` says callers assemble systems via `src/farmbench/engine/systems.ts#createStandardSystems` and assert completeness with `#standardSystemNames`. `lat.md/architecture.md#Rulesets and comparability` says a stable system set is required for comparable, deterministic seasons. `lat.md/design-decisions.md#Comparability contracts` calls `standardSystemNames` the single expected-set contract.

## What the code actually does — the core guarantee holds

The decisive design fact is that **neither function takes `FarmState`**. Both take only `StandardSystemOptions` (`systems.ts:38-61`). Those options are assembled from the catalog and run configuration, never from `activeDomains`:

- Dispatcher: `systemOptions` at `src/farmbench/runner/dispatcher.ts:386-406` reads `run.catalog.animals/apiary/crops/events/grainHandling/competitors` plus `catalogSystemOptions(...)` (`:68-100`), then builds `systems: createStandardSystems(systemOptions)` (`:414`) and `expectedSystems: standardSystemNames(systemOptions)` (`:415`) **once, at session creation**.
- Facade: `endPhase` builds `defaultOptions` from `run.catalog` at `src/farmbench/engine/facade.ts:241-254`, resolves `systems ?? cached ?? createStandardSystems(defaultOptions)` (`:256`), and derives `resolvedExpected` from `standardSystemNames(defaultOptions)` (`:263-265`).

`standardSystemNames` (`:124-142`) and `createStandardSystems` (`:145-200`) branch on `options.events/animals/apiary/supplyShocks/competitors` — all catalog-driven. Catalog loading is immutable for a run and catalog identity is hashed into provenance (`lat.md/catalog.md#Catalog bundle`). Adding livestock, bees or a machine mutates state only; it cannot change these options. Therefore the set cannot drift with domain activation.

`createAquacultureSystem` (`:102-112`) is pushed unconditionally at `:175`, so even a domain that is absent at opening has a reserved tick slot. `scoring` and `observation` are reporting passes with no factory (`tick.ts:16-17,33-34`).

## Probe evidence

Seed-1 session system set and expected set are identical and invariant:

```
["climate","events","scheduler","agronomy","livestock","apiary",
 "aquaculture","machinery","labor","markets","competitors","finance"]
```

| Checkpoint | `session.systems` names | `standardSystemNames` from catalog |
|---|---|---|
| Opening | 12 names (above) | same 12 names |
| After `buy_livestock` | identical | identical |
| After `manage_bees establish` | identical | identical |
| After `buy_machine` | identical | identical |
| After 1460-tick year | identical | identical |

The mid-season probe confirms the same 12-name set in the baseline run, the pivot run before day-181 activation, immediately after apiary establishment, after the second enterprise, and at end of year. `sameSystemSetBaselineVsPivot:true`. `standardNamesFromCatalogOpening === standardNamesFromCatalogAfter:true`.

## What is broken or missing

Nothing in the fixed-set construction path fails under this lens. One residual weakness is worth recording as a low-severity note: `assertSameSystemSet` compares system **names** only (Stage 6). Because the option object that determines physics is captured once and never fingerprinted into the assertion, a same-name/different-configuration substitution (for example, a different `events` catalog passed into `createEventSystem`) would satisfy the set check. This is outside the domain-activation lens — catalog edits are pinned by the catalog hash in provenance — but it means "same system set" is a weaker claim than "same physics".

## How to fix

Keep the state-independent construction as-is. To strengthen the claim, have `createStandardSystems` attach a short config fingerprint to each returned system (or have `createSession` store a hash of `systemOptions`) and have `assertSameSystemSet` compare names plus that fingerprint, so a same-name configuration drift fails loudly as well.
