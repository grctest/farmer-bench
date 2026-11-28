# Stage 8 — Products and grading

Verdict: partial. Evidence: source-verified.

Product: graded carcass at 210¢/lb (`catalog/data/products/livestock.json`). `beefCarcassGrade:209-243` derives prime/choice/select/standard from persisted weight, ration completeness and health; `beefCarcassGradeForHerd:245-258` feeds it from the herd's `feedLot.components`; `processorDeliveryAcceptance:738-781` ignores caller grade arguments (`:723`). `grade-discounts.ts` prices the ladder, and the processing outlets (`tools/registry/markets.ts:1294`, `tools/livestock/registry-livestock-depth.ts:563`) apply the same haircut at every outlet.

Gap (FF-F5): no seeded two-pen probe proves higher grade earns more cash at equal weight; the arithmetic is source-verified only.
