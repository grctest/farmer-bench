# Stage 5 — System-set construction

`createStandardSystems` and `standardSystemNames` must return the same tick-system list regardless of how many domains are active.

## Intent (docs)

`lat.md/simulation.md#Tick ordering` fixes the ordered system list; `lat.md/architecture.md#Rulesets and comparability` says `assertSameSystemSet` compares names exactly so no run can silently drop or add a physics slot.

## Source-verified

- `src/farmbench/engine/systems.ts#standardSystemNames:144-162` returns a list conditioned **only** on `StandardSystemOptions` presence (`events`, `animals`, `apiary`, `supplyShocks`, `competitors`); it never reads `FarmState` or `activeDomains`.
- `createStandardSystems:165-230` builds a system for each of those same options in the same order (climate → events → scheduler → agronomy → livestock → apiary → aquaculture → machinery → labor → markets → supplyShocks → competitors → finance).
- The session captures both from one `systemOptions` object at creation: `src/farmbench/runner/dispatcher.ts#createSession:395-424` sets `systems: createStandardSystems(systemOptions)` and `expectedSystems: standardSystemNames(systemOptions)`. The facade mirrors this at `engine/facade.ts:278-302`.
- `catalogSystemOptions(catalog, rulesetId)` (`systems.ts:71-120`) supplies the option set from the **catalog and ruleset**, not from farm state; standard runs intentionally omit supply shocks (`:87-101`), realism_v1 includes them (`:102-119`).

## Verdict

**Functional for the lens.** Adding livestock/apiary/machinery mid-season changes `activeDomains` but cannot change either the built systems or the expected names, because both are frozen at session start from catalog options. The set can differ between rulesets/catalogs by design, which is a comparability boundary, not a domain leak.
