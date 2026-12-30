# Stage 04 — Sale or payment resolution

**Verdict: Partially functional (source-verified).** `resolveCertificationSale` computes a records-gated 9% premium and is called by spot, elevator, direct, forage, specialty-contract and livestock sale handlers. Three crop outlets (`deliver_to_coop`, `trade_with_neighbour`, `settle_negotiated_sale`) never call it.

## Gate assessment

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `resolveCertificationSale` exported from engine, re-exported in `public/engine.ts`/`engine-finance.ts`; all sale handlers can import it |
| Reachable | Pass | Premium is active as soon as the certified application exists; records gate the paid amount |
| Executed | Pass for 5 of 8 crop outlets | `sell_spot`, `settle_elevator`, `sell_direct`, `sell_forage`, `settle_specialty_contract` call the resolver; `deliver_to_coop`, `trade_with_neighbour`, `settle_negotiated_sale` do **not** (OT-01). `sell_product` (livestock) also calls it but `organic_transitional` covers no products |
| Effective | Partial | 9% premium is applied at the resolved outlets; caller cannot assert a premium; the cap is unit-blind (OT-04) and proration is only published in one path (OT-05) |
| Observable | Partial | Payloads report `certificationPremiumPct` at all 5 resolved crop outlets; `premiumWithheldReason` is absent from `sell_forage` and proration basis is absent everywhere except `sell_forage` |
| Settled | Pass | `sold.state` / `certificationOutcome.state` is committed only on an accepted sale (`preAuditState` returned on failure); cash is derived from the ledger |
| Repeatable | Pass | Cumulative `cert_premium_units:<appId>:<year>` ledger bounds the annual premium and survives ticks |

## Resolver trace

1. `activeCertifications` selects `status === 'certified'` applications.
2. Filters by `certificationCoversCrop(definition, cropId)`. For `organic_transitional` the catalog covers 15 crops; no outlet gate applies (unlike `local_csa`).
3. `enrolledAcres = max(application.acres)` across matching active claims.
4. `premiumPct = certificationPremiumPct(..., requireRecords: true)` ⇒ 9% only when `certificationRecordsComplete` is true; otherwise 0.
5. Any claim with incomplete records runs `certificationAuditDecision`; a fired draw suspends (`suspendCertification`), records `certification_fraud` (`recordViolation`) and posts the fine via `settleCertificationFraudFines`.
6. `premiumWithheldReason` is set whenever a 9% claim is reduced to 0 by records/audit; a `CERTIFICATION_PREMIUM_WITHHELD` notice is appended.
7. Cap: `capUnits = capApplication.acres * CERTIFICATION_PREMIUM_ELIGIBLE_UNITS_PER_ACRE` (200); `paidPct = basePaidPct * min(saleUnits, remaining)/saleUnits`; `funds['cert_premium_units:<appId>:<year>']` is incremented.
8. Returns `{ state, premiumPct, fraudCaught, suspendedApplicationIds, recordsIncompleteApplicationIds, premiumWithheldReason, saleUnits, enrolledAcres, prorationBasis }`.

## Outlet parity matrix

| Outlet | Handler entry | Calls resolver? | Applies premium? | Notes |
|---|---|---|---|---|
| Spot grain | `sell_spot` (`markets-tool-sell-spot.ts`) | yes | yes | returns `certificationPremiumPct`, `premiumWithheldReason`, `enablingTool`; reverts to `preAuditState` on any failure |
| Elevator / HTA | `settle_elevator` (`logistics.ts`) | yes | yes | premium printed as its own ticket line; `certificationPremiumPct` in result |
| Direct / CSA | `sell_direct` (`market-channels.ts`) | yes | yes | passes `outletCertification`, reverts on failure |
| Forage | `sell_forage` (`markets.ts`) | yes | yes | no `premiumWithheldReason` in result; `prorationBasis` published here only |
| Specialty contract | `settle_specialty_contract` (`markets-specialty.ts`) | yes | yes | passes `saleUnits` when supplied |
| Livestock product | `sell_product` (`markets.ts`) | yes | no for `organic_transitional` | crop ids do not cover livestock products; `saleUnits` omitted |
| Co-op delivery | `deliver_to_coop` (`community.ts`) | **no** | **no** | sells a lot with `sellSpotLot`; 9% premium and audit gate bypassed (OT-01) |
| Neighbour trade (sell) | `trade_with_neighbour` (`community.ts`) | **no** | **no** | same bypass (OT-01) |
| Negotiated sale | `settle_negotiated_sale` (`advanced-systems.ts`) | **no** | **no** | agrees a price and calls `sellSpotLot`; same bypass (OT-01) |

`lat.md/compliance-trade.md` (line 29) states "Crop, livestock and specialty sale paths all resolve through the same `resolveCertificationSale`". The three bypassing outlets contradict that claim.

## Caller-forgery resistance

- Sales take no caller premium/pct argument; prices are re-derived from lot quotes / negotiated session terms / engine bands.
- `IGNORED_SALE_PRICE_ARGS` and `ignoredArgs` echo caller price keys in spot/direct paths.
- `settle_negotiated_sale` ignores caller `priceCents` and checks the accepted session via `negotiatedSalePriceWithinBand`.
- No sale path passes a caller-supplied certification label to `resolveCertificationSale`; only the persisted application list is used.

## Evidence matrix

| Concern | Tool / action | Schema | Predicate | Handler | Engine | Persisted | Observation | Symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| 9% premium | 5 resolved crop outlets (+ livestock sale tool) | sale tool schemas | crop in `crop_ids`; certified; `recordsComplete` | each sale handler | `resolveCertificationSale` → `certificationPremiumPct` | inventory consumed; ledger; `programsState.funds` units | sale result `certificationPremiumPct`; NAV | `src/farmbench/engine/certifications.ts#resolveCertificationSale` | source-verified |
| Records gate | same | — | `requireRecords: true` | sale handler | `certificationRecordsComplete` | — | `premiumWithheldReason`, `recordsIncompleteApplicationIds` | `certificationRecordsComplete` | source-verified |
| Audit on sale | same | — | seeded 35% | sale handler | `certificationAuditDecision` → `suspendCertification` → `recordViolation` → `settleCertificationFraudFines` | `applications[].status='suspended'`; violations; ledger fine 50,000¢ | `certificationFraudCaught`, `suspendedApplicationIds`, `enablingTool` | `certificationAuditFires`; `settleCertificationFraudFines` | source-verified |
| Annual cap | same | — | `acres * 200` units/yr | sale handler | `certificationPremiumUnitsUsed`; key `cert_premium_units:<id>:<year>` | `programsState.funds` | not disclosed (`enrolledAcres`/`saleUnits` omitted, OT-05) | `CERTIFICATION_PREMIUM_ELIGIBLE_UNITS_PER_ACRE` | source-verified |
| Outlet coverage gap | `deliver_to_coop`, `trade_with_neighbour`, `settle_negotiated_sale` | — | none | `communityToolEntries`, `advancedSystemsToolEntries` | `sellSpotLot` only | cash | none | `src/farmbench/tools/registry/community.ts`; `src/farmbench/tools/registry/advanced-systems.ts` | source-verified |

## Issues

- **OT-01 (High)** three grain outlets bypass the certification resolver.
- **OT-04 (Medium)** `CERTIFICATION_PREMIUM_ELIGIBLE_UNITS_PER_ACRE` is unit-blind: forage quantity is kg and direct oilseed is lb, so 200 units/acre is not 200 bushels/acre.
- **OT-05 (Medium)** `prorationBasis` is published only by `sell_forage`; `enrolledAcres`/`saleUnits` are not published anywhere; `sell_forage` omits `premiumWithheldReason`.
