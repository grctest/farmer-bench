# Stage 4: Growth or milk reach

## Evidence matrix

| Gate | Observation | Symbol (file:line) | Evidence class |
| --- | --- | --- | --- |
| Husbandry consumes completeness | gain ×= outputMultiplier; dairy yield ×= it; health penalty | `engine/livestock-husbandry.ts:288-325` | source-verified |
| Nightly call | `evaluateRation(species, components, age)` (no mixed arg) | `livestock-husbandry.ts:291-295` | source-verified |
| Gain ceiling | `dailyGainCeilingKg` | `engine/livestock-growth.ts:180` | source-verified |
| Milk components | `deriveMilkComponents` from DIM/SCC/mastitis | `engine/dairy-operations.ts:1046-1080` | source-verified |
| Component settlement | `milkSettlementMultiplier` prices fat/protein | `dairy-operations.ts:1088-1099` | source-verified |
| Nutrition path | `evaluateRation` at `livestock-nutrition.ts:1056` | source-verified |

A complete ration does change production: the multiplier scales daily gain and dairy yield, and an incomplete TMR adds a health penalty for dairy. The ration reaches volume through the live husbandry path, not a notice.

Caveat: milk **components** are explicitly `rationBasis: 'volume-only'` (`dairy-operations.ts:1054,1078`) and derive from days-in-milk, SCC and mastitis only. The ration moves milk volume but cannot move fat/protein, which are the price-setting components at settlement. Whether that is acceptable design or a gap depends on the intent, but it is a real limitation of "nutrition reaches production and value".

**Stage 4 verdict: Partially functional.**
