# Stage 4: Toxicity and withdrawal

## Evidence matrix

| Gate | Observation | Symbol (file:line) | Evidence class |
| --- | --- | --- | --- |
| Dose assessment | `doseMgPerHead = kg·copperMgPerKg/head`, severity saturates at 50 mg/head | `engine/livestock-nutrition.ts:570-578` | source-verified |
| Health penalty | base 6 + 22·severity | `livestock-nutrition.ts:583-589` | source-verified |
| Mortality/infected | 20% mortality share; per-head cap | `livestock-nutrition.ts:576-594` | source-verified |
| Withdrawal | 28 days / 112 ticks | `livestock-nutrition.ts:98,595-596` | source-verified |
| Vet bill | 5,000 + 750/head, posted to veterinary/cash | `tools/livestock/registry-livestock.ts:754-773` | source-verified |
| Per-head stamps | `copperDoseStamps`, disease `copper_toxicity`, withdrawal | `livestock-nutrition.ts:744-759` | source-verified |
| Once per dose | `copperDoseStampKey` + `copperAlreadyDosed` | `registry-livestock.ts:735-753` | source-verified |
| Sale block | withdrawal gates across sale/food-safety paths | `engine/food-safety.ts:413-421`; `engine/zone-observability.ts:672-708` | source-verified |
| Observation | `COPPER_RISK` notice with band and `switch to sheep-mineral` | `engine/observe.ts:2605` | source-verified |

A forced copper dose changes herd health, kills a severity share, stamps a 28-day withdrawal, and posts a vet expense. The withdrawal is enforced by the sale/food-safety gates, so a treated animal cannot be sold inside the window. The dose is idempotent per lot/day, so a retry does not double-charge.

**Stage 4 verdict: Fully functional.**
