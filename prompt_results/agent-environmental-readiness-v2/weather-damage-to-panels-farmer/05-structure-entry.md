# Stage 5 - Structure entry

Question: does the structure created by `convertFieldToEnergy` reflect damage and derate energy capacity?

Evidence class: source-verified. Runtime: not re-probed.

## What works

- **The conversion creates a real structure.** `convertFieldToEnergy` appends `{ id: site.id, name: '<technology> energy installation', capacity: acres, capacityUnit: 'acres', condition: 100, resaleValueCents: 60% of capital }` (`src/farmbench/engine/diversified-enterprises.ts:752-765`).
- **Damage writes structure condition and resale together.** `applyStructureConditionWrite` (`src/farmbench/engine/machinery.ts:574-586`) recomputes resale from the full-condition basis; `applyStructureWeatherDamage` uses it for every damaged structure (`src/farmbench/engine/infrastructure-assets.ts:1350-1355`).
- **Damage derates metered energy.** `settleEnergyContracts` resolves the structure by site id and applies `energyCapacityFactor(structure.condition)` to the resource kWh (`src/farmbench/engine/diversified-enterprises.ts:899-906`; factor at `:122-127`, linear from 1 at 100 to 0 at 0).
- **The derate is visible.** `get_structure_status.capacityFactor` and `get_enterprise_status.energySiteStatus.conditionFactor` publish it (`src/farmbench/tools/registry/infrastructure.ts:461-471`; `src/farmbench/tools/registry/diversification.ts:486-496`).

## What is broken or missing

1. **Fail-open default when the structure is missing.** `const conditionFactor = energyCapacityFactor(structure?.condition ?? 100)` (`src/farmbench/engine/diversified-enterprises.ts:902`). If the structure record is gone (removed, sold, or a corrupted/legacy state) while the energy site remains, settlement assumes a pristine panel and pays full capacity instead of refusing or writing down. WD-08.
2. **The structure has no field link, so panel damage is not exposure-scoped** (see [03-hail-swath.md](03-hail-swath.md), WD-01).
3. **The derate is sampled once a year.** Settlement reads condition at the settlement call; damage after the call has no effect until the next year, and a site damaged to condition 0 before settlement is only floored by the 40% contract guarantee (see [06-nav-haircut.md](06-nav-haircut.md)).
4. **Condition loss is not bounded per year for energy sites.** Each storm event costs up to 40 points and events can recur within a year; a structure can reach 0 with no aggregate limit, after which further damage is a no-op but the decommission payable is unchanged.

## Fixes

- Replace the fail-open default with an explicit refusal (`STRUCTURE_MISSING` with `enablingTool: 'get_structure_status'`) or a zero factor when the site exists without its structure.
- Link the energy structure to its field (`fieldId`) so swath and exposure apply.
- Publish the condition used in settlement (`lastSettledConditionFactor` is persisted on the site but not exposed by `get_enterprise_status`).
- Consider an annual aggregate damage cap or a per-event idempotency key on the structure (machines have `lastStormDamageEventId`, structures do not).
