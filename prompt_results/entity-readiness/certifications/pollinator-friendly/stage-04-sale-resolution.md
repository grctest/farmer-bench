# Stage 4 - Sale or payment resolution

**Verdict: Partial.** `resolveCertificationSale` is the single state-derived premium authority for the main crop and livestock outlets, it pays only with complete records, and a caller cannot pass a premium. Two defects remain: the acreage proration compares acres with product units and resets per sale (so honest bulk sales underpay and split sales multiply the premium), and several cash crop outlets never call the resolver.

Worked example: seed `1`, `realism_v1`, `standard` opening, 365 days / 1,460 ticks. Soybean catalog price 1,150 c/bu; 40 acres at APH 55 bu/ac = 2,200 bu.

## Evidence matrix

| Gate | Reality | Evidence | Class |
|---|---|---|---|
| Exposed | Premium is applied inside `sell_spot`, `sell_direct` (market channels), `settle_elevator`, specialty settlement, the forage sale and livestock-product sales. | `markets-tool-sell-spot.ts:390-403`; `market-channels.ts:1179-1191`; `logistics.ts:1866-1889`; `markets-specialty.ts:1741-1810`; `markets.ts:854-905`; `registry-livestock-sales.ts:912-934` | source-verified |
| Reachable | The certification must be active (`certified`) and cover the sold crop id; no caller argument is needed. | `src/farmbench/engine/certifications.ts:246-269,1039-1084` | source-verified |
| Executed | `resolveCertificationSale` computes eligible and record-gated premiums, runs the seeded sale audit, suspends caught claims and posts the fraud fine. | `src/farmbench/engine/certifications.ts:1039-1223` | source-verified |
| Effective - record gate | `requireRecords: true` means incomplete records pay 0% and emit the withheld reason. | `src/farmbench/engine/certifications.ts:1132-1150,1181-1204` | source-verified |
| Effective - every eligible outlet | Forward-contract delivery (`marketing-contracts.ts:1279-1304`), Night limit-order fills (`market-system.ts:1785-1800`) and negotiated sales (`advanced-systems.ts:780-798`) call `sellSpotLot` directly without the resolver. | as cited | source-verified |
| Effective - caller cannot forge | Sale tools take no certification/premium argument; price-like caller args are rejected or echoed (`sell_spot` rejects them, `settle_elevator` echoes them). | `markets-tool-sell-spot.ts:249-261`; `logistics.ts:2108-2113` | source-verified |
| Effective - proration | `premium_pct * min(1, application.acres / saleUnits)` per sale; `saleUnits` is the lot quantity in its product unit (bu, lb, kg, head, bunches). | `src/farmbench/engine/certifications.ts:327-330`; call sites above | source-verified |
| Observable | `certificationPremiumPct`, `premiumWithheldReason`, `recordsIncompleteApplicationIds`, `suspendedApplicationIds` and `enablingTool` appear in most sale results; only the forage sale publishes `certificationProrationBasis`. | `markets.ts:894-895`; `markets-tool-sell-spot.ts:921-937`; `logistics.ts:2090-2106`; `market-channels.ts:1353-1365` | source-verified |
| Recoverable | Records can be filed before retrying; a suspended claim can be reinstated for a fee. | stages 3 and 7 | source-verified |
| Durable | The premium is embedded in the posted sale price, not a second posting; suspension at sale persists in the returned state. | `markets-tool-sell-spot.ts:691-785` | source-verified |

## Trace

| Element | Value |
|---|---|
| Public tools/actions | `sell_spot`, `sell_direct`, `settle_elevator`, `settle_specialty_contract`, `sell_forage`, `sell_product`, `send_to_processing`. |
| Exact schema | Each takes lot/product, quantity and optional ids; none declares a certification or premium argument. Price-like keys are rejected (`sell_spot`) or echoed (`ignoredArgs`). |
| Registration / availability | Market/livestock domains, `M/A/E`; no certification prerequisite. |
| Handler | The call sites listed in the matrix. |
| Engine mutation | `resolveCertificationSale` (`certifications.ts:1039-1223`), then `sellSpotLot` settles the price with the premium baked in. |
| Scheduler / Night caller | Night limit fills (`market-system.ts`), forward deliveries (`marketing-contracts.ts`) bypass it; the Night certification audit is separate (`lending-night.ts:132-144`). |
| Persisted state | Sale ledger rows, inventory decrements, `programsState.applications` audit markers, suspension fields, compliance violations. |
| Invariants | `assertCertifications`; ledger balance; `settleCertificationFraudFines` keeps one fine per recorded violation. |
| Observation / alert | Sale result fields above; `CERTIFICATION_PREMIUM_WITHHELD` notice. |
| Ledger / NAV | Premium raises `crop_sales` (or proceeds) once through the sale price; the fraud fine debits `fines`; suspension moves `certificationNavCents`. |
| Source symbols | `resolveCertificationSale`, `certificationPremiumPct`, `activeCertifications`, `certificationOutletMatches`, `certificationRecordsComplete`. |
| Evidence class | source-verified; runtime behavior **not re-probed**. |

## Proration arithmetic (source-derived, seed `1`, `realism_v1`, `standard`, 365 days)

| Case | Enrolled acres | Sale units | Rate | Premium on 2,200 bu x 1,150c |
|---|---|---|---|---|
| One bulk sale | 40 | 2,200 bu | 6% x 40/2,200 = 0.109% | ~2,760 cents |
| 55 sales of 40 bu | 40 | 40 bu each | 6% each | ~151,800 cents |
| One 1-bu sale | 1 | 1 bu | 6% | ~69 cents per call |

The same formula is applied to kg, lb, head and bunches, so the ratio has no consistent unit.

## Findings

- **CER-02 (High)** - proration mixes acres with sale units and resets per sale; honest bulk sales are underpaid by roughly two orders of magnitude and split sales multiply the premium without a cumulative cap. The result fields `prorationBasis`/`enrolledAcres` exist but are dropped by every caller except the forage sale.
- **PF-N11 (Medium)** - three cash crop outlets (forward delivery, limit-order fill, negotiated sale) bypass `resolveCertificationSale`, so the same claim pays no premium there and the records/audit gate is not applied there.
- **PF-N6 (Medium)** - the low-drift practice the premium depends on is recorded from self-declared ticket fields (stage 2).
