# Stage 3 - Pivot A: add an enterprise

Verdict: **Fully functional**.

Goal: establishing bees, poultry or livestock makes new state present, activates the correct domain, and the next tick simulates it - without assuming tools are un-gated.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Bee establish | `manage_bees` action `establish` (`src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBees`), catalog-gated by `max_colonies` and `hive_value_cents`, deterministic colony id with high-water mark | source-verified |
| Poultry | `manage_poultry` (`src/farmbench/tools/registry/poultry.ts#poultryToolEntries`) with registered actions; `registerPoultryCycle` opts a herd in | source-verified |
| Livestock | `buy_livestock` (`registry-livestock-sales.ts`) with capacity caps and reserves | source-verified |
| Domain activation | `hasDomain`, `activeDomains`, `domainCapabilityMap`, `assertDomainCapabilities` (`src/farmbench/engine/active-domains.ts`) - livestock on non-empty herd, bees on colonies, etc. | source-verified |
| Next tick | `createStandardSystems` assembles the fixed set; `runTick` asserts `assertSameSystemSet` so a new domain advances in its existing slot (no system added) | source-verified |
| Optional seams | `ExtendedSystemsState` optional keys are omitted canonically until populated | source-verified |

## Gate results

- Exposed: pass - one entry per tool; domain `livestock`.
- Reachable: pass - cash, catalog gate, prerequisite herd/housing.
- Executed: pass - synchronous state creation with unique ids.
- Effective: pass - domain capability map sees the new seam and the tick advances it.
- Observable: pass - status tools list the new enterprise.
- Settled/durable: pass - optional seam persists.
- Repeatable: pass.

No findings at this stage.
