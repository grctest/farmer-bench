# Stage 4 — Quality

**Verdict: Mostly ready.** Warm milk is now graded into sale revenue through spoilage and SCC/component pricing, but quality is not carried into a persisted dump record.

## What works

- `src/farmbench/engine/dairy-operations.ts#milkSpoilageShare` (`:270-286`) returns a graded share from temperature and hours uncollected; unlike the prior audit it now has a production caller.
- `sellLivestockProduct` computes `daysUncollected` from the herd's `lastMilkDay`, calls `milkSpoilageShare(tankTempC, daysUncollected × 24)` and multiplies revenue by `(1 - share)` (`registry-livestock-sales.ts:740-753`).
- Milk grade/components are state-derived: `deriveMilkComponents`, `milkComponentPricing`, `milkGrade` and `milkSettlementValueCents` are applied at sale (`registry-livestock-sales.ts:676-718`), with SCC premium/penalty bands documented in `lat.md/livestock#Dairy and processing`.
- `milkSettlementValueCents` and the extended grade table carry premiums to cash (`lat.md/enterprise-economics#Chains and sale paths`).

## What is broken / missing for an agent

- `milkSpoilageShare` divides hours by a flat 12-hour constant with no calibration band; warmed milk has no `dumpedKg`/grade persisted alongside the sale.
- The agent cannot observe the applied spoilage share until after a sale; `get_dairy_status` reports `dumpShare` but not spoilage or `lastMilkDay`.

## How to fix

- Publish `spoilageShare`/`hoursUncollected` in `get_dairy_status` and observation, calibrate the 12-hour divisor, and persist a graded `dumpRecords` entry with kg/value/reason.

## Citations

`lat.md/enterprise-economics#Chains and sale paths`; `lat.md/livestock#Dairy and processing`; `src/farmbench/engine/dairy-operations.ts:270-286,373-453`; `src/farmbench/tools/livestock/registry-livestock-sales.ts:676-753`.
