# Stage 4 — Certified sale

## Scope and fixture

Harvest and sell through `sell_spot`, `sell_direct`, `settle_elevator`, or contract outlets; trace `resolveCertificationSale` and `certificationRecordsComplete` so the premium is paid only for eligible crops with complete records, caller prices cannot override it, and every outlet enforces the same gate.

Fixture: seed `certified-organic-audit`; ruleset `standard`; opening `standard`; horizon 365 days, year 0. No dispatcher probe; `source-verified`.

## Stage verdict

**Partially functional.** The premium gate is implemented through one shared authority (`resolveCertificationSale`) and invoked from every crop/livestock sale path; caller prices are rejected or echoed; records completeness is required for the premium. The remaining parity risk is that sale paths read the raw catalog definitions rather than the `certificationsWithTransitional` fallback used by enrollment (COEF-10, Low); the premium is correctly withheld until records are complete.

## Gate summary

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | `sell_spot` (markets-tool-sell-spot, phase `E`), `sell_direct` (market-channels, `M/A/E`), `settle_elevator` (logistics, `M/A/E`), `sell_product` / `sell_forage` (markets), `settle_specialty_contract` (markets-specialty) all expose crop/lot/quantity plus optional `signalRef`/`scheduleHaul` where relevant. |
| Reachable | Pass | Standard opening has `F-001` corn/soy/wheat and machinery; a sale needs an inventory lot and, for `sell_direct`, an active certification where the channel declares one. |
| Executed | Pass | Each outlet calls `resolveCertificationSale({state, definitions, cropId, seed, clock, saleUnits, ...})` and applies the returned premium to the engine-derived price; writeback is the same `programsState.funds` cap ledger. |
| Effective | Pass | `certificationPremiumPct(requireRecords:true)` skips any application whose `certificationRecordsComplete` is false; `certificationCoversCrop` bounds crop/product; `certificationOutletMatches` gates `local_csa` to a matching declared channel; livestock-product certs are withheld at non-processor outlets. |
| Observable | Pass | Every sale result reports `certificationPremiumPct`, plus `premiumWithheldReason`, `recordsIncompleteApplicationIds`, `suspendedApplicationIds`, `enablingTool: log_certification_record`; observation `sales.credentials` shows the same `recordsComplete`. |
| Settled/durable | Pass | Premium is embedded in the price passed to `sellSpotLot` (no separate weekend/NAV instrument); cumulative eligible units persist in `programsState.funds['cert_premium_units:<app>:<year>']`. |
| Repeatable | Pass | The cap is cumulative per application-year; chunking sales cannot multiply the premium; a second year reinitialises the year key. |

## Trace matrix

| Outlet | Registration & availability | Handler / schema | Certification gate | Price authority / caller override | Ledger / NAV | Source symbol — evidence |
|---|---|---|---|---|---|---|
| `sell_spot` | `markets-tool-sell-spot.ts` order 22, domain `markets`, phase `E`; `crop`/`cropId`/`crop_id`, `quantity`/`qty`, `lotId`/`lot_id`, `signalRef`, `scheduleHaul`; dry-run admitted | sell_spot handler | `resolveCertificationSale` (no outlet declaration; `local_csa` cannot pay on spot), `saleUnits = quantity`, `requireRecords` | rejects any spot-price key with `INVALID_SALE`/`CALLER_PRICING_IGNORED`; quote from `marketPrice` × destination standing; premium `settledPricing.priceCentsPerUnit × (1 + pct/100)`; `sellSpotLot(..., trustedPrice=true)` disables anti-mint re-derivation | `sellSpotLot` posts cash/revenue and decrements the lot; ledger keyed once | `tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` (line 123), `certifications.ts#resolveCertificationSale` — `source-verified` |
| `sell_direct` | `market-channels.ts` order 78, domain `markets`, phase `M/A/E`; channel, crop, quantity, lotId; price keys admitted only as echoes | sell_direct handler | first `CERTIFICATION_REQUIRED` gate when `channel.requires_certification` (must be an active definition of that id; food_hub requires `local_csa`); then `resolveCertificationSale` with `outletCertification = channel.requires_certification` | caller price keys returned in `ignoredArgs`; `directSalePriceCents(base, channelPremiumPct, standing)` then `settledLotPriceCents`; premium applied to the engine price; channel capacity checked in channel units (`directSalesCounterKey`) | `sellSpotLot` + `direct labour` ledger + standing delta | `tools/registry/market-channels.ts#marketChannelsToolEntries` (line 499) — `source-verified` |
| `settle_elevator` | `logistics.ts` order 54, domain `logistics`, phase `M/A/E`; lotId/ticketId (legacy quantityBu/priceCentsPerBu is preview-only) | settle_elevator handler | `resolveCertificationSale` with `cropId = marketCrop`, `saleUnits = quantity` after the hauled-lot/drying/grade/malting chain | caller `priceCentsPerBu`/`basisCentsPerBu`/`premiumCentsPerBu` are ignored/echoed; price = canonical lot settlement + malting + certification; `sellSpotLot(..., trustedPrice=true)`; ticket adds a `certificationPremiumCents` line | settlement ticket reconciles to posted cash; replay blocked by persisted ticket id | `tools/registry/logistics.ts#settle_elevator` (1486), `engine/elevator.ts#buildSettlementTicket` — `source-verified` |
| `sell_product` (livestock) | `markets.ts` order 52, domain `markets`, phase `M/A/E` | sell_product handler | processor path calls `resolveCertificationSale({cropId: CULL_PRODUCT_BY_SPECIES[species] ?? species, processorOutlet:true})`; non-processor sales of livestock products use the same authority with `processorOutlet` absent (withholding welfare/grass-fed per `certificationPremiumPct`) | caller price keys are ignored via `PRODUCT_PRICE_ARGS`; base from catalog/processor quote | processor settlement posts a receivable; certification premium rides the payout | `tools/registry/markets.ts#sell_product` (1372), `tools/livestock/registry-livestock-sales.ts` (~1012) — `source-verified` |
| `sell_forage` | `markets.ts` order 51.9, domain `markets` | sell_forage handler | `resolveCertificationSale` with the lot's provenance crop (`marketCropId`) | caller price keys ignored; `settled.priceCentsPerUnit × (1 + pct/100)` | `sellSpotLot` posts cash | `tools/registry/markets.ts#sell_forage` (1125) — `source-verified` |
| Contract outlet | `settle_specialty_contract` (markets-specialty.ts order 33), plus market contracts | handler | `resolveCertificationSale` at `markets-specialty.ts:1906`; contract lot price comes from `specialty-contracts.ts` | contract price is engine-derived; caller discounts are clamped; premium applied to the contract settlement price | contract settlement posts cash/receivable once | `tools/registry/markets-specialty.ts#settle_specialty_contract` (~1906) — `source-verified` |

## Premium eligibility and cap detail (source-verified)

- `certificationCoversCrop(definition, cropId)` returns true for listed `product_ids`; livestock-product definitions (`welfare`, `grass_fed`) never cover their feed `crop_ids`. `organic`/`organic_transitional` cover the listed crop ids (`organic_transitional` uses `['*']`).
- `certificationPremiumPct` takes the maximum active rate; `requireRecords:true` drops any application whose records are incomplete; `local_csa` additionally requires `outletCertification === 'local_csa'`.
- `resolveCertificationSale` computes `enrolledAcres = max(active application acres)`, uses `CERTIFICATION_PREMIUM_ELIGIBLE_UNITS_PER_ACRE = 200` to compute `capUnits`, reads `programsState.funds['cert_premium_units:<app>:<year>']`, and pays `basePaidPct × eligibleUnits / saleUnits`. Cumulative units are written back to that fund key, so splitting a sale cannot multiply the premium.
- If an audit fires on an incomplete claim during a sale, `basePaidPct` becomes 0 (no premium) and the application is suspended; the sale still proceeds at the un-certified price and the result discloses `premiumWithheldReason`. This is a deliberate "greenwashing is detectable and priced" design.
- Fixture arithmetic: a 40 ac certified corn crop at the catalog APH 180 bu/ac = 7,200 bu, base quote 460c/bu = 3,312,000c; the 9% transitional premium is ≈298,080c gross on a full-yield sale (cap 40 ac × 200 = 8,000 bu, so the cap does not bind). `local_csa` (12%) on a declaring direct channel is higher than `organic_transitional` (9%) and the two are not summed (max only).

## Findings

- COEF-10 (Low): raw vs transitional catalog definitions parity across sale outlets.
- COEF-01 / COEF-02 (High) surface at the sale boundary too (audit timing and record double-counting).

