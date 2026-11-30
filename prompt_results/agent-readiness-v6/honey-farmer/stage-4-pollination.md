# Pollination — honey farmer

**Verdict: Fully functional for technical pollination — economics unproven (HNY-01).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Exposed | `manage_bees offers/accept_contract/inspect_contracts` | contract registry live | source-verified |
| Hives | `hiveCount`, `effectiveHives:672`, `requiredHivesPerAcre:539`, reserved colonies | live | source-verified |
| Windows | contract windows, field seams, delivery evidence | live | source-verified |
| Settlement | `settlementKind` (`bees.ts:304,1537,1575`) disclosed by `inspect_contracts:227` | HNY-05 resolved | source-verified |
| Standing | missed-contract standing effects | live | source-verified |

## Trace

Offer discovery, hive reservation, contract windows and settlement kind are live and observable; the prior settlement-kind gap is resolved (HNY-05). No profitability claim (HNY-01).

## How to fix

Add apiary-only seed drivers.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — HNY-01 remains open in current source. Current relevant symbols: `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement`, `src/farmbench/engine/bees.ts#colonyWaterHaulCostCents`, `src/farmbench/engine/bees.ts#DROUGHT_DEARTH_SEVERITY`, `src/farmbench/engine/bees.ts#WATER_HAUL_CENTS_PER_L`. Historical stage analysis above is retained; no runtime probe was run.
