# Stage 4 - Housing guide: do `HOUSING_GUIDE_MATRIX` and `eggPremiumMultiplier` pay?

## What the loop needs

If the housing guide advertises an egg premium for a housing kind, a flock housed that way should receive it at settlement.

## Source trace

`src/farmbench/engine/housing.ts#HOUSING_GUIDE_MATRIX` (193-290): `freerange` has `eggPremiumMultiplier: 1.12` plus a health bonus and 20 welfare points; `confinement` is 1.0 with ventilation cost and higher outbreak mortality. `#eggPremiumMultiplierFor(kind)` (304-306) is the single read.

Live callers:

- `src/farmbench/engine/grazing.ts:122` derives `RANGE_EGG_PREMIUM_PCT` (test fixture only - Stage 5).
- `src/farmbench/tools/livestock/registry-livestock-sales.ts#eggHousingPremiumMultiplier` (310-324) resolves the laying herd's facility kind (or her housing seam) and returns `eggPremiumMultiplierFor('freerange'|'confinement')`; it is applied at line 1242 for every egg sale.
- `src/farmbench/engine/livestock-welfare.ts:120` reads `welfareHousingPoints`, which feeds the welfare score and premium at sale (`welfarePremiumMultiplier`, `registry-livestock-sales.ts:1084-1085`).

## What works

Guide compliance pays twice and both are live: the 1.12 egg premium and the welfare premium. A confinement facility gets neither range premium.

## What is broken or missing

The housing premium is resolved from **one** herd - the first egg lot's origin herd (`eggSourceHerd`, lines 732-750) - while the sale can consume several lots from different flocks. A shipment mixing range and confined eggs pays the range premium if the first lot is range (F-19-02).

## Fix

Resolve the housing premium over every contributing lot's origin herd and take the minimum (worst-case), consistent with `worstGrade` for the grade.
