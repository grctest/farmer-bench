# Stage 4 - Sale or payment resolution

- Persona: seed `1`, ruleset `realism_v1`, `standard` canonical opening, horizon 365 days / 1,460 ticks.
- Runtime: **not re-probed**. Verdict: **Partial**.

## Question

Does `resolveCertificationSale` pay the `local_csa` premium only on the restricted outlet set at every eligible outlet, and can a caller claim it without the recorded status?

## Evidence matrix

| # | Claim | Evidence class | Exact symbol | Result |
|---|---|---|---|---|
| 4.1 | Exactly one outlet declares `requires_certification: local_csa` (`food_hub`) | committed-artifact | `src/farmbench/catalog/data/markets/markets.json` | holds |
| 4.2 | The direct-channel sale refuses the requiring outlet without an active `local_csa` application | source-verified | `src/farmbench/tools/registry/market-channels.ts` `CERTIFICATION_REQUIRED` gate over `activeCertifications` | holds |
| 4.3 | The premium is resolved from persisted status, never a caller argument | source-verified | `src/farmbench/engine/certifications.ts#resolveCertificationSale`; `#certificationPremiumPct`; caller price keys echoed in `ignoredArgs` | holds |
| 4.4 | The premium is applied to the price and reaches cash at `food_hub` | source-verified | `market-channels.ts` `price = round(settledPrice * (1 + premiumPct/100))` → `sellSpotLot` → ledger `cash`/`crop_sales` | holds |
| 4.5 | Non-requiring outlets pay no `local_csa` premium | source-verified | `local_csa` outlet branch in `certificationPremiumPct`/`resolveCertificationSale` | holds (spot, elevator, specialty, forage, livestock product, processor all pass no outlet id) |
| 4.6 | A caller cannot pass a boolean "requires certification" to unlock the premium | source-verified | `#certificationOutletMatches` returns `true` for boolean `true`; committed test pins it | **no** - latent contract (CER-12) |
| 4.7 | Sale volume proration is economically sound and bounded | source-verified | `certificationPremiumPct` `min(1, application.acres / saleUnits)`; `resolveCertificationSale` `prorationBasis` | **no** - per-call cap in mixed dimensions (CER-02) |
| 4.8 | A caught audit removes only the caught program's premium for that sale | source-verified | `resolveCertificationSale` `paidPct = fraudCaught ? 0 : premiumPct` | **no** - zeroes every program's premium for the sale (LCSA-15) |
| 4.9 | The sale result explains a withheld premium | source-verified | `premiumWithheldReason`, `CERTIFICATION_PREMIUM_WITHHELD` notice; `certificationPremiumPct` in sale data | holds only when an *outlet-eligible* premium existed; a wrong outlet is silent |

## Full trace

- **Public tool/action.** `sell_direct` (`market-channels.ts`, order 78, domain `markets`, phase `M/A/E`). Other `resolveCertificationSale` consumers: `sell_spot` (`markets-tool-sell-spot.ts`), `settle_elevator` (`logistics.ts`), `sell_forage` and `send_to_processing` (`markets.ts`), specialty settlement (`markets-specialty.ts`), livestock product sale (`registry-livestock-sales.ts`).
- **Schema.** `sell_direct` has no hand-written schema; the provider schema is generated. `channel`/`buyer`/`buyerId`, `crop`/`cropId`, `quantity`/`qty` are read; price/grade keys are echoed in `ignoredArgs`.
- **Registration and availability predicate.** One `sell_direct` entry, no `available` gate, phase `M/A/E`.
- **Handler.** `buyerStandingBlock` → channel lookup → crop acceptance → `requires_certification` gate → quantity/lot/grade/capacity/labour checks → `resolveCertificationSale` → `sellSpotLot` → direct-sales counter and counterparty standing update.
- **Engine mutation.** `resolveCertificationSale` may suspend caught applications, record a violation and post the fraud fine; `sellSpotLot` consumes the lot quantity and posts the sale. On a settlement refusal after the audit, the handler returns `preAuditState`, discarding the audit effects.
- **Scheduler/Night caller.** None; the sale is synchronous. The same audit also runs at Night (stage 3).
- **Persisted state and invariants.** `extendedSystems.marketSalePaths.directSales[channel:crop:unit]`, `directSalesDay/YearIndex`, `counterpartyStanding[channel]`; certification suspension/records from the audit. `assertStateInvariants` runs at the phase boundary.
- **Observation/alert.** `get_market_channels` rows carry `requires_certification` and a clock-derived `gateSatisfied`; the sale returns `certificationPremiumPct` and, when withheld, the reason and enabling tool.
- **Ledger/NAV settlement.** `sellSpotLot` posts cash/crop-sales at the premium-inclusive price; the premium is real sale revenue, not a ledger mint. The fraud fine posts `fines`/`cash`/`accounts_payable`.

## Findings

- **CER-02 (High).** Per-call proration of the premium.
- **CER-12 (Low).** The outlet certification contract is split: `certificationOutletMatches` accepts boolean `true` as "any program", the committed unit test pins that, and only `sell_direct` passes the catalog id while the other sale paths never enforce `requires_certification` at all. A future catalog outlet on a spot/specialty path would be neither gated nor paid.
- **LCSA-15 (Low).** A fraud catch on one active program zeroes the premium from every other active program for that sale (`paidPct = fraudCaught ? 0 : premiumPct`).
