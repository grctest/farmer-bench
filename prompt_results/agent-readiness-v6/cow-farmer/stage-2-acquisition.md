# Acquisition — cow farmer

**Verdict: Fully functional for technical acquisition — economics unproven (COW-01).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Exposed | `buyLivestock` (`registry-livestock-sales.ts`) `dairy_cow`/`beef_cow_calf`/`feedlot`, `order_input`, `manage_forage`, `manage_pasture` | aliases + schemas live | source-verified |
| Reachable | housing capacity, cash, delivery | live | source-verified |
| Executed | purchase age defaults + starter reserves | wave-1 fix live | source-verified |
| Work orders | forage activation path | live | source-verified |
| Economics | no cattle-only margin | COW-01 | committed-artifact |

## Trace

Purchase, delivery, housing and forage activation are live with candidate-derived reserves and age defaults. No profitability claim (COW-01).

## How to fix

Add cattle-only seed drivers with positive NAV assertions.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — COW-01 remains open in current source. Current relevant symbols: `src/farmbench/engine/manure-management.ts#mmpCadenceStatus`, `src/farmbench/engine/dairy-operations.ts#headWeightedTankTempC`, `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`, `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`. Historical stage analysis above is retained; no runtime probe was run.
