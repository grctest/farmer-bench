# Stage 3: Completeness

**Auditor question.** Trace traceabilityComplete; does an incomplete chain change buyer acceptance or price?

## Design claim

An untraceable lot should be blocked or repriced at sale.

## Source-verified evidence

`engine/food-safety.ts#traceabilityComplete` (`:310-327`) requires a stable id/product and a real origin reference. `tools/livestock/registry-livestock-sales.ts:598-609` blocks residue-tested products with `TRACEABILITY_INCOMPLETE` and `enablingTool:'manage_livestock action:inspect'`. `engine/food-safety.ts#lotConsumptionBlock:445-480` re-checks traceability for the food-bank outlet and finished goods; `engine/community.ts#neighbourSaleBlock:334-350` gates honey/finished goods on `chainAuditReport(state).traceable`.

## Runtime / artifact evidence

Source-verified gate chain; no untraceable-lot sale was dispatcher-observed.

## Verdict

**WORKS — completeness is a real sale gate, not an advisory flag.**

## Fix

None.

