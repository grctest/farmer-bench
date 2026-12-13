# Stage 10 - Byproducts and manure

**Entity:** `layer`. **Scenario:** 60 hens, seed `farmer-seed-11`, `realism_v1`, 365 days (chosen, not simulated). Source-verified.

**Stage verdict: Partially functional.** Manure accrues per head per tick, can be land-applied with setback/capacity rules or removed at a cost, and persists across the phase boundary; but the catalog prices manure while no herd-to-lot sale outlet exists (L-F05).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `apply_manure`, `manage_livestock action=remove_manure`. |
| Reachable | PASS | Application requires a field, an owned herd and `manureKg` in stock; removal requires stock and cash.
| Executed | PASS | The tick accrues `herd.manureKg`; `apply_manure` subtracts it and credits field nutrients; `remove_manureLivestock` subtracts it and charges handling.
| Effective | PASS | Nutrient content, winter ban/frozen ground/snow block, setbacks to water/well/house are enforced.
| Observable | PASS | Remaining manure kg and handling cost are returned; `econ.warnings` explain blockage.
| Settled / durable | PASS | `manureKg` persists on the herd across ticks/phases.
| Repeatable | PARTIAL | Land application and removal repeat; a sale cannot, because there is no lot.

## Trace

| Step | Tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation | Ledger / NAV | Exact symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Accrual | engine | every herd tick | `updateLivestock` | `manureKg += daily_manure/4` | `advanceHerdForTick` | `herd.manureKg` | herd detail | none | `livestock-tick.ts` (`manureKgPerHead`) | source-verified |
| Apply | `apply_manure {fieldId, herdId, manureKg, acres, applicationMethod}` | manure tool | `applyManure` | herd manure down, field nutrients up | n/a | herd manure, field nutrient state | result | none (nutrient benefit) | `tools/registry/manure.ts#applyManure` | source-verified |
| Remove | `manage_livestock action=remove_manure` | livestock owned | `removeManureLivestock` | manure down, handling cost posted, care `clean` recorded | n/a | herd manure, care ledger | removed kg/cost | contractor_expense/cash | `registry-livestock.ts#removeManureLivestock` | source-verified |
| Bedding | `manage_litter` | registered poultry | `performSpeciesChore` | litter condition, bedding care stamp | litter decay | species detail | alert | chore cost | `species-husbandry.ts#advanceSpeciesChoresNight` | source-verified |

## Findings in this stage

- **L-F05 (Medium)** - the products catalog prices `manure` at 2c/kg, but herd manure never becomes an inventory lot: the only outlets are `apply_manure` (nutrient transfer) and paid `remove_manure`. Fix and regressions: [findings-and-fixes.md](findings-and-fixes.md#l-f05).

## Positive evidence

- Accrual is per head and quarter-day, so manure mass is not a flat per-herd constant; the 0.025 kg/head/day catalog figure is the source.
- Bedding and manure are distinct: stale bedding lowers litter condition and health but does not become saleable manure.
- The winter ban, frozen ground, snow cover and setback distances are enforced before any application, and unknown distances are treated as non-compliant rather than compliant.

## Negative evidence / gaps

- No sale path for manure, despite the catalog price (L-F05).
- The manure handling charge is posted only for swine at Night (`SWINE` guard in `advanceHerdForTick`); layer handling is charged only when `remove_manure` is invoked. This is visible but asymmetric across species.
