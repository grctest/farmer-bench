# Stage 2 — Component pricing

The persona's first lever is whether butterfat and protein units change the payable amount. Current source shows they do: components are derived from herd state and priced through one engine multiplier that reaches cash at settlement.

## What works

- `deriveMilkComponents` (`dairy-operations.ts:450-464`) derives fat/protein from lactation day, SCC and mastitis cases; `registry-livestock-sales.ts:682-703` averages across dairy herds and calls `milkComponentPricing` (`:691`).
- `milkComponentPricing` (`dairy-operations.ts:558-580`) delegates to `milkSettlementMultiplier` (`:575`); the component adjustment uses `proteinPriceAdjustmentCentsPerCwt` and `butterfatPriceAdjustmentCentsPerCwt` against the Class III base (`:505-516`, `MILK_CLASS_III_BASE_CENTS_PER_CWT:481`), clamped to [0.7, 1.25].
- The live collect path also prices components once: `registry-livestock.ts:789-890` calls `milkComponentPricing` and records `milkFatPct`/`milkProteinPct`/`milkComponentMultiplier` in its result data, with a comment at `:794` that pricing waits for settlement.
- At sale, `milkSettlementValueCents` (`dairy-operations.ts:547-553`) applies `netMultiplier` to the catalog-value book (`registry-livestock-sales.ts:715-719`).

## What is broken or missing for an AI agent

- `milkCollectValueCents` (`dairy-operations.ts:533-545`) books milk at catalog value and applies no quality at collection; a agent reading the herd ledger before sale sees no quality-adjusted value.
- Component prices are calibrated constants in `CALIBRATED_DAIRY` (`calibrated-livestock.ts:119-135` region) with no component band surfaced in validity gates, so the agent has no published target to optimise toward.
- `lactationCurveFraction` (`dairy-operations.ts:42`) — named in [[lat.md/livestock#Dairy and processing]] — has no production caller; `dailyMilkKg` uses `calibratedPeakYieldKg()` instead. A documented helper is dead (F-04).

## How to fix

Expose the component multiplier and target component bands in observation, and either wire or remove `lactationCurveFraction`.

## Evidence

- `src/farmbench/engine/dairy-operations.ts:42,450-464,481,505-516,547-580`; `tools/livestock/registry-livestock-sales.ts:682-719`; `tools/livestock/registry-livestock.ts:789-890`.
- Probe unavailable (F-08). [[lat.md/enterprise-economics#Chains and sale paths]]
