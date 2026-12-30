# Stage 09 — When to sell or cull, and price by quality

**Verdict: Fully functional (source-verified).**

## Evidence matrix

| Gate | Public surface | Registration / availability | Handler → mutation | Night/scheduler | Persisted state | Observation / alert | Ledger / NAV | Source symbol | Class |
|---|---|---|---|---|---|---|---|---|---|
| Spent-hen classification | `cull_livestock` / `manage_livestock action=sell` quote | `cullClassForHerd` | layer: `age >= 400 || condition <= 2 || health < 70` → `spent_hen`, else `prime`; `monthsLate = min(12, floor((age-400)/60))` | read-only | `herd.daysSinceBirth`, `conditionScore`, `healthPct` | cull quote/observation | — | `engine/livestock-cohorts.ts#cullClassForHerd` | source-verified |
| Spent-hen price | live sale | `cullPriceCurve` + catalog floor | spent_hen multiplier 0.25 × listed; floor = catalog `spent-hens` 150c/head → 150c | — | — | quote `priceCentsPerHead` | credit cash / debit livestock | `registry-livestock.ts#cullQuoteForHerd`; catalog `spent-hens` 150c | source-verified |
| No caller grade/price override | live sale | `sellLivestock` | caller `priceCentsPerHead`/`priceCentsPerKg` ignored; caller `cullClass` may only discount further; `monthsLate` may only increase | — | — | `ignoredArgs`/`rejectedCullArgs` | settlement derived from state | `registry-livestock.ts#sellLivestock` | source-verified |
| Sale gate same at all outlets | `sell` / `cull_livestock` / `send_to_processing` | `livestockSaleGate` | quarantine, withdrawal, control zone, standstill, deadstock, clinical sickness, immature batch | — | `herd.disease`, `herd.treatments`, `quarantineUntilDay` | rejection codes | no cash before gate | `engine/livestock-sale-gate.ts#livestockSaleGate` | source-verified |
| Months-late cap | — | `cullPriceCurve` | `multiplier = base × (1 - min(0.5, late × 0.05))`; 12-month cap prevents negative/zero | — | `monthsLate` | quote note | — | `livestock-ration.ts#cullPriceCurve` | source-verified |
| Too-early forfeits lay | — | `cullClassForHerd` on a prime layer sells at full live price but remaining lay is lost | — | — | — | — | — | same | source-verified |
| Egg pricing per graded dozen | `sell_product` | see stage 08 | shell × housing × grade; caller cannot set flat 320 or override | — | lot grade, origin | — | — | `registry-livestock-sales.ts#sellLivestockProduct` | source-verified |

## Trace

1. `cullClassForHerd` derives the spent class from `daysSinceBirth`,
   `conditionScore` and `healthPct` only. A caller cannot upgrade to prime.
2. `cullQuoteForHerd` computes the curve; the catalog `spent-hens` floor
   (150c/head) beats the 0.25× curve, so the settled spent-hen price is at
   least 150c/head.
3. `sellLivestock` reads state-derived price; caller price arguments are
   echoed as ignored. Welfare and procedure multipliers are state-derived.
4. `liveHeadSaleGateBlock` runs the shared sale gate before any head/cash
   moves (withdrawal, quarantine, control zone, standstill, deadstock).
5. Eggs are priced by graded dozen (shell/housing/grade) at the single product
   settlement; a flat 320c dozen is never applied and `eggPremium`-
   style caller claims are ignored.

## Timing arithmetic

- A purchased layer starts at age 126d; `age >= 400` is reached after 274 days.
  Four mandatory ticks/day × 274 = 1,096 ticks — inside the 1,460-tick horizon.
- Selling before 400d forfeits remaining lay; selling far past 400d hits the
  months-late haircut (capped at 12 months/50%).
