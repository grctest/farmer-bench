# Findings and fixes: manure → digester → power → nutrient

Evidence: source-verified. No runtime probe was run.

## F-01 (High) Biogas settlement reports gross cash as net

- Where: `src/farmbench/tools/registry/diversification.ts:361-377` (`revenueCents: DIGESTER_ANNUAL_REVENUE_CENTS`, `flatCashCents`); engine net cash `src/farmbench/engine/diversified-enterprises.ts:1226-1289`.
- Why it matters: the ledger credits `annualRevenue − digestateValue − digestateCost`, but the tool reports the gross figure as cash.
- Fix: report the engine net (`result.revenueCents`) and publish `grossRevenueCents`, `digestateValueCents` and `digestateCostCents` separately; never label gross as cash.
- Positive regression: reported cash equals the cash delta in the ledger.
- Negative regression: a settlement with a large digestate cost reports a smaller net, not the gross.

## F-02 (High) Retire/rebuild reuses ids and can settle twice in one year

- Where: `nextDiversifiedAssetId` (`diversified-enterprises.ts:485-497`), `diversifiedLifecycleKey` (`:447-449`), `settleBiogasRevenue` (`:1215-1221`), digestate lot id `:1290`.
- Why it matters: ids are derived from live records only, so a rebuilt asset repeats `DIGESTER-<year>-1`, and the lifecycle key changes with install day, giving a fresh once key and a duplicate `DIGESTATE-...` lot id.
- Fix: persist a monotonic per-family sequence high-water mark independent of live records, and key settlement on `digesterId:yearIndex` where the id is never reused.
- Positive regression: rebuild yields `DIGESTER-<year>-2` and a second settlement is refused.
- Negative regression: the retained digestate lot keeps a unique id.

## F-03 (Medium) Digestate lot has no provenance distinction

- Where: `diversified-enterprises.ts:1305-1314`; `byproductSaleGate` `:303`.
- Fix: add a `source: 'digester'` provenance field and have sale paths gate on it.
- Positive regression: digestate is recognised as a byproduct.
- Negative regression: a purchased input cannot masquerade as digestate.

## F-04 (High) Digestate credits only nitrogen

- Where: `diversified-enterprises.ts:1571-1576`.
- Why it matters: the lot is valued as full N/P/K but only N is applied; P/K value is expensed to `fertilizer` and never reaches the soil.
- Fix: derive N/P/K from the digestate profile and pass all three to `applyNutrients`.
- Positive regression: P/K soil pools rise after application.
- Negative regression: a zero-quantity lot applies nothing.

## F-05 (Medium) Nitrogen rate grows with field size

- Where: `diversified-enterprises.ts:1538-1541`, `:1571`.
- Why it matters: `appliedKg` is capped by field acres and N is `appliedKg × 0.075`, so a bigger field gets a bigger N rate per hectare.
- Fix: compute a fixed kg/ha rate from digestate composition and scale total N by the actual applied kg, not the field acres.
- Positive regression: the same digestate mass gives the same kg/ha on any field.
- Negative regression: a larger field does not receive more N per hectare.

## F-06 (Medium) No work order or agronomic gates on digestate application

- Where: `applyDigestate` (`diversified-enterprises.ts:1494-1603`).
- Why it matters: unlike manure, digestate bypasses setback, winter-ban, incorporation and work-order labour.
- Fix: route the application through the manure application authority (or reuse its setback/winter checks) and a work order.
- Positive regression: a compliant spring application succeeds.
- Negative regression: a frozen-ground application is refused or penalized as manure is.

## F-07 (Medium) Lien rejection points at the wrong enabling tool

- Where: `src/farmbench/tools/registry/diversification.ts:91-94`.
- Fix: forward the guard's own `enablingTool` (`pay_off_lien` before payoff, then `release_lien`).
- Positive regression: an unpaid pledge returns `pay_off_lien`.
- Negative regression: after payoff it returns `release_lien`.

## F-08 (Medium) Digestate costs post without an affordability check

- Where: `diversified-enterprises.ts:1261-1289`.
- Fix: apply the same `INSUFFICIENT_FUNDS` guard the build path uses, or book the shortfall to a payable.
- Positive regression: a funded farm pays in cash.
- Negative regression: an unfunded farm gets a refusal or a payable, not negative cash.

## F-09 (Low) NAV delta is horizon-ambiguous

- Where: `diversified-enterprises.ts:1032-1039`.
- Fix: define the delta as one settled year including digestate handling, or label it as a multi-year figure.
- Positive regression: the published delta equals the one-year NAV change of a settled digester.
- Negative regression: a second year is not counted twice.
