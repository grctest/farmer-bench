# Stage 2 - What it actually does versus what it only records

Audit context: seed `farmbench-audit-certification-auditor-02`; ruleset
`realism_v1`; opening `standard`; horizon 365 days / 1,460 ticks. No runtime
probe (not re-probed).

## Gate

The certification must change a real sale price and eligibility, not just
append a certificate record. `resolveCertificationSale` must consume persisted
certification status so a certified premium is actually paid, and enrollment
and suspension must have downstream effects.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Premium reaches settlement | `resolveCertificationSale` is called by `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:393-403`), `sell_direct` (`src/farmbench/tools/registry/market-channels.ts:1179-1190`), `settle_elevator` (`src/farmbench/tools/registry/logistics.ts:1866-1876`), `sell_forage` (`src/farmbench/tools/registry/markets.ts:854-865`), processor delivery (`src/farmbench/tools/registry/markets.ts:1855-1866`), `settle_specialty_contract` (`src/farmbench/tools/registry/markets-specialty.ts:1761-1779`) and livestock-product sales (`src/farmbench/tools/livestock/registry-livestock-sales.ts:921-934`) | source-verified |
| Premium is a price multiplier, not a memo | e.g. `markets-tool-sell-spot.ts:691-697` `settledPricing.priceCentsPerUnit * (1 + certificationPremiumPct / 100)`; `market-channels.ts:1241-1244`; `logistics.ts:1880-1884`; `markets.ts:1867-1869` and `:866-868`; `markets-specialty.ts:1776-1779`; `registry-livestock-sales.ts:1226-1245` | source-verified |
| Status consumed from persisted state | `src/farmbench/engine/certifications.ts:246-269` `activeCertifications` reads `extendedSystems.certifications.applications` and derives status from the clock (`certificationStatus`, :79-105); no sale schema carries a premium or certification-status argument | source-verified |
| Hard outward gate | `src/farmbench/tools/registry/market-channels.ts:556-579`: a channel with `requires_certification` refuses unless an active application for that program exists; the food-hub channel declares `local_csa` (`src/farmbench/catalog/data/markets/*.json`) | source-verified |
| Suspension has downstream effects | A suspended application is not "active", so no premium; NAV books `-feeCents` (`src/farmbench/engine/scoring.ts:861-870`); a caught claim posts a 50,000 c fine and a `certification_fraud` violation (`src/farmbench/engine/certifications.ts:1151-1211`) | source-verified |
| Enrollment has downstream effects | Fee posts `marketing` debit / `cash` credit (`src/farmbench/tools/registry/certification.ts:198-230`); a 0-transition application is certified immediately (`certifications.ts:867-887`) and appears in observation/deadlines | source-verified |
| A label alone does not pay | `certificationPremiumPct` with `requireRecords: true` skips applications failing `certificationRecordsComplete` (`certifications.ts:316-320`, `:1132-1150`) | source-verified |
| Outlet coverage is not uniform | `src/farmbench/engine/market-system.ts:1784-1811` Night limit-order fills call `sellSpotLot` directly with the spot quote and never call `resolveCertificationSale`; forward-contract settlement (`src/farmbench/engine/marketing-contracts.ts`) is likewise outside it | source-verified (CERT-16) |
| Caller cannot supply the premium | No certification or sale schema exposes a certification premium/price authority; sale tools mark the price engine-derived so the anti-mint clamp does not re-derive it | source-verified |

## Full trace

| Trace element | Value | Evidence class |
|---|---|---|
| Public tool/action | `sell_spot`, `sell_direct`, `settle_elevator`, `sell_forage`, `send_to_processing`, `settle_specialty_contract`, `sell_product` (delegating to `sellLivestockProduct`) | source-verified |
| Exact schema | Sale schemas carry lot/product/quantity and outlet arguments; none declares a certification premium, certificate label or certified price (price-like caller keys are ignored/echoed) | source-verified |
| Registration / availability predicate | Ordinary markets/livestock entries; the food-hub certification gate is a handler check, not a registry predicate | source-verified |
| Handler | The sale handlers above; certification resolution is inline before `sellSpotLot`/ledger posting | source-verified |
| Engine mutation | `src/farmbench/engine/certifications.ts#resolveCertificationSale` (:1039-1223) -> `#certificationPremiumPct` (:275-334) -> sale price; on a caught claim `#suspendCertification` (:929-952), `#recordViolation` (compliance.ts:1064-1098) and `#settleCertificationFraudFines` (:666-730) | source-verified |
| Scheduler/Night caller | Night: `src/farmbench/engine/finance/lending-night.ts:132-144` `settlementSweepsNight` -> `auditCertificationsNight`; sale audit inline in the sale handlers | source-verified |
| Persisted state and invariants | `extendedSystems.certifications.applications`, `extendedSystems.compliance.violations`, ledger postings; `assertCertifications` validates applications/records | source-verified |
| Observation / alert | `CERTIFICATION_PREMIUM_WITHHELD` notice (`certifications.ts:1189-1204`); sale data `certificationPremiumPct`, `certificationFraudCaught`, `recordsIncompleteApplicationIds`, `suspendedApplicationIds`, `premiumWithheldReason`; credentials slice (`observe-views.ts:1622-1658`) | source-verified |
| Ledger / NAV settlement | Premium is inside the sale cash posting (not a second posting); fine posts `fines`/`cash`/`accounts_payable`; NAV bucket `certificationNavCents` | source-verified |
| Exact source symbols | `certifications.ts#resolveCertificationSale`, `#certificationPremiumPct`, `#activeCertifications`, `#suspendCertification`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (base price) | source-verified |
| Evidence class | source-verified | - |

## Assessment

**Pass: a certification changes real price and eligibility, with an outlet
gap.** It multiplies the settled price at every major crop and livestock cash
outlet, gates the food-hub channel outright, and a suspension removes the
premium and writes the fee down in NAV. It is not merely a certificate record.
The gap is that Night limit-order fills and forward-contract deliveries settle
without consulting certification at all, so the same certified lot pays a
premium at spot and none through a limit order (CERT-16).
