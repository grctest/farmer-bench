# Stage 3 - Components

Do fat/protein derivation, Class III bases, component premiums/penalties and grade thresholds reach lot value and cash?

Evidence class: **source-verified**. Runtime **not re-probed**.

## Trace

| Gate | Tool/action | Engine | Persisted | Observation | Ledger | Exact symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Component derivation | collect (milk) | `deriveMilkComponents({daysInMilk, scc, mastitisCases})` | herd/pricing result | collect result | - | `src/farmbench/engine/dairy-operations.ts#deriveMilkComponents` (called at `registry-livestock.ts` and `livestock-cohorts.ts`) | source-verified |
| Component pricing | collect + sale | `milkComponentPricing({fatPct, proteinPct, scc, antibioticScreenPositive, skillFactor})` -> `componentMultiplier`, `sccDiscount`, `netMultiplier`, `rejected` | - | - | - | `src/farmbench/engine/dairy-operations.ts#milkComponentPricing` | source-verified |
| Class III / settlement | sale | `milkSettlementMultiplier` -> `sccPriceAdjustmentCentsPerCwt`; `milkSettlementValueCents` prices the lot | - | - | cash credit at `sell_product` | `src/farmbench/engine/dairy-operations.ts#milkSettlementValueCents`, `src/farmbench/engine/calibrated-livestock.ts#sccPriceAdjustmentCentsPerCwt` | source-verified |
| Grade thresholds | sale | `milkGrade`: premium when net >= 0.95 and no reason, standard >= 0.8, else utility; reasons for below-reference fat/protein and SCC > 200 | - | outlet result grade | - | `src/farmbench/engine/dairy-operations.ts#milkGrade` | source-verified |
| Caller price keys | sale | `MILK_OUTLET_OVERRIDE_KEYS` ignored and echoed (`grade`, `premium`, `priceCents`, `sccOverride`, ...) | - | `ignoredArgs` | - | `src/farmbench/engine/dairy-operations.ts#MILK_OUTLET_OVERRIDE_KEYS`, `#milkOutletBlock` | source-verified |

## Assessment

Every named calibrated helper is live: `woodLactationYieldLbPerDay` (yield), `sccPriceAdjustmentCentsPerCwt` (settlement), `dairyDryOffDue` (dry-off), `CALIBRATED_DAIRY` (constants), `milkSccDiscountFactor` (via `livestock-depth.ts`). Collection prices the lot at catalog value and settlement applies components once (no double multiplier, per the code comment at `registry-livestock.ts`). Caller grade/price overrides are echoed, not honoured. No finding at this stage.
