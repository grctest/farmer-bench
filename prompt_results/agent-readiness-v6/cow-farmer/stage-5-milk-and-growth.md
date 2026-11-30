# Milk and growth — cow farmer

**Verdict: Fully functional for technical milk/growth — economics unproven (COW-01).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Exposed | `manage_livestock` collect/set_milking/dry_off, `manage_dairy` get_dairy_status/cool_tank/service_cooler | canonical live reads (`livestock.ts:69,73,118`) | source-verified (COW-02 resolved) |
| Milk | `dailyMilkKg:62`, `dairyTankTick:343`, `woodLactationYieldLbPerDay:156` | live callers | source-verified |
| Components | `milkComponentPricing:727`, SCC | engine-derived | source-verified |
| Dry-off | `shouldDryOff:539`, `dairyDryOffDue:244` (305 d) | live | source-verified |
| Gate | parlor/robot gate, cooling/dump | reaches settlement | source-verified |

## Trace

Calibrated lactation, components/SCC, tank cooling and dry-off are live and state-derived; the prior discovery gap is resolved (COW-02). No profitability claim (COW-01).

## How to fix

Add dairy-only seed drivers with positive NAV assertions.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — COW-01 remains open in current source. Current relevant symbols: `src/farmbench/engine/manure-management.ts#mmpCadenceStatus`, `src/farmbench/engine/dairy-operations.ts#headWeightedTankTempC`, `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`, `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`. Historical stage analysis above is retained; no runtime probe was run.
