# Stage 7 - Service quality and gates

Verdict: **Fully functional**.

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Rented colonies land on the field | apiary seams are set to the offer field at acceptance | source-verified: `src/farmbench/tools/livestock/registry-apiary-contracts.ts:507-525` |
| Pollination-sensitive requirement published | `requiredHives = ceil(acres * requiredHivesPerAcre(crop))` | source-verified: `registry-apiary-contracts.ts:108-115`; `src/farmbench/engine/bees.ts#requiredHivesPerAcre` |
| Shortfall reduces rather than silently succeeds | `coverage = min(1, fulfilled / requiredHives)` multiplies the settlement | source-verified: `src/farmbench/engine/bees.ts:1748-1765` |
| Hives stop on-farm contribution while rented | the active-contract colony ids are excluded from on-farm apiary contribution | source-verified: `bees.ts:816-840,1088` |
| Second use impossible | disposal/sale of reserved colonies returns `CONTRACT_REVIEW_REQUIRED` | source-verified: `bees.ts:2046-2054,2110-2118` |
| Spraying a blooming field beside hives checked | `contractBloomSpray` plus `beeHazardYieldFactor`; fallout docks the fee | source-verified: `bees.ts:1700-1745` |
| Apiary quality gates do not conflict | no apiary-quality gate is consulted in the accept path | source-verified: `registry-apiary-contracts.ts:331-581` |
