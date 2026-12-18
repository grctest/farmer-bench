# Stage 4 - Sale or payment resolution

**Verdict: Partially functional.** `resolveCertificationSale` is the single premium authority and is called from every sale family that can carry a covered product. For `grass_fed` it pays the full 10% on milk/wool/cull-cow/lamb at product and processor outlets, withholds it at alternate milk outlets, requires complete records, and cannot be set from caller price keys. The remaining defects are the uncapped-premium/per-acre-fee asymmetry (`GFA-02`), a double-penalty interaction (`GFA-07`), a cross-certification zeroing bug (`GFA-08`), a processed-goods dead end (`GFA-10`), the shared acreage-vs-units proration (`CER-02`) and the documented species-level scope with no herd-level check at sale (`CER-13`).

Coordinates: seed `grass-fed-audit-2026` (declared, no draw evaluated), ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks.

## What the design intends

`lat.md/compliance-trade.md` (Certifications): `resolveCertificationSale` pays the premium only when `certificationRecordsComplete` passes the audit; crop, livestock and specialty sale paths all resolve through the same function so a suspended claim cannot be paid by switching channel; premiums prorate against published enrolled acres, compare the outlet's declared certification value through `#certificationOutletMatches`, and apply on the forage outlet as well as spot, direct and livestock sales.

## Trace

1. **Engine authority.** `src/farmbench/engine/certifications.ts#resolveCertificationSale` (lines 1039-1223). Inputs: state, definitions, `cropId`, seed, clock, optional `saleUnits`, `outletRequiresCertification`, `outletCertification`, `processorOutlet`, and `recordViolation`.
2. **Eligibility filter.** Active (derived-certified) applications are filtered by `#certificationCoversCrop(definition, cropId)`, by `processorOutlet === false` for livestock-product programs, and by the `local_csa` outlet match. `grass_fed` covers only its four `product_ids` (feed crops are rejected by `#isLivestockProductCertification`), and its processor gate applies only when a caller explicitly passes `false`.
3. **Rate.** `#certificationPremiumPct` takes the best active rate. With `requireRecords: true` a claim whose `#certificationRecordsComplete` is false is skipped. For livestock-product programs `saleUnits` is forced to `undefined`, so the rate is the published 10% regardless of volume; for other programs it is `premium_pct * min(1, acres / saleUnits)` (`CER-02`).
4. **Call sites (all source-verified).**
   - `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` (line 921) - backs `sell_product` (`src/farmbench/tools/registry/markets.ts` order 52) and the livestock branch of `sell_direct` (`src/farmbench/tools/registry/market-channels.ts` line 1021). `cropId = productId`; `saleUnits = quantity`; `processorOutlet = productId !== 'milk' || milkOutlet === 'processor'`, where `milkOutlet` is the `MILK_ALTERNATE_OUTLETS` enum (donation, feed_diversion, custom_slaughter, insurance, salvage, collateral) or `processor`.
   - `src/farmbench/tools/registry/markets.ts` `send_to_processing` (line 1855) - `cropId = CULL_PRODUCT_BY_SPECIES[species]` (dairy/beef -> `cull-cow`, sheep -> `lamb`), `processorOutlet: true`, no saleUnits.
   - `src/farmbench/tools/registry/markets.ts` `sell_forage` (line 854) - crop id from lot provenance or caller `alfalfa`.
   - `src/farmbench/tools/registry/markets-tool-sell-spot.ts` `sell_spot` (line 393) - crop id, sale units.
   - `src/farmbench/tools/registry/market-channels.ts` `sell_direct` crop branch (line 1179) - channel outlet certification forwarded.
   - `src/farmbench/tools/registry/logistics.ts` `settle_elevator` (line 1868) and `src/farmbench/tools/registry/markets-specialty.ts#postSpecialtySettlement` (line 1761) - crop settlement.
5. **Premium application.** Each handler multiplies its engine-derived price or payout by `(1 + premiumPct/100)` and posts the result: e.g. `registry-livestock-sales.ts` line 1227 folds it into `settlementStageMultiplier` before `baseRevenueCents` and the ledger at lines 1487-1518; `send_to_processing` at line 1867 prices `certifiedPayoutCents`; `sell_direct` at line 1243; `sell_spot` applies it at `markets-tool-sell-spot.ts` line 695; `sell_forage` at `markets.ts` lines 866-868. No handler accepts a caller premium: price-like keys are rejected or echoed (`ignoredCallerArgs`, `ignoredArgs`).
6. **Record gate and withdrawal.** With incomplete records, `premiumPct` is 0 (the best other certification may still pay), a `CERTIFICATION_PREMIUM_WITHHELD` notice is appended with `uniqueNoticeId`, and `premiumWithheldReason` plus `recordsIncompleteApplicationIds` are returned to the tool result. A suspended application is not active, so it cannot pay at any outlet.
7. **Audit side effect.** For every active covering claim with incomplete records, `#certificationAuditFires` draws on the `events` stream; a hit suspends, records a violation and fines. `fraudCaught` is farm-wide for the sale: `paidPct = fraudCaught ? 0 : premiumPct` (line 1181).
8. **Rollback.** The livestock sale captures `preAuditState` before the certification call and every later rejection (milk outlet, tank/SCC, antibiotic, honey gate, cooler) returns `preAuditState`, so a rejected sale does not keep the audit suspension or fine. `sell_direct`, `sell_spot` and `settle_elevator` do the same.
9. **Persisted effects.** Suspension writes `status`, `suspendedUntil*`, `lastAudit*`; the fine posts debit `fines` / credit `cash` and `accounts_payable`; the violation is appended to `extendedSystems.compliance.violations`.

## Outlet coverage for `grass_fed` products

| Outlet | Product | Certification call | Pays 10%? |
|---|---|---|---|
| `sell_product` (markets) | milk, wool, cull-cow, lamb | `sellLivestockProduct` | yes; milk only at `processor` |
| `sell_direct` (market-channels) livestock branch | milk, wool, cull-cow, lamb | `sellLivestockProduct` | yes; milk only at `processor` |
| `send_to_processing` | cull-cow, lamb via `CULL_PRODUCT_BY_SPECIES` | `resolveCertificationSale` | yes |
| `manage_livestock action:sell` (live cull) | live head | none | no premium |
| `process_livestock` / value-added finished goods | processed dairy/meat | none | no premium |
| donation/salvage/insurance/collateral milk outlets | milk | `sellLivestockProduct` with `processorOutlet: false` | no |

## Evidence matrix

| Claim | Authority | Evidence class | Result |
|---|---|---|---|
| One premium authority used by all sale families | seven call sites above | source-verified | pass |
| Product scope enforced (feed crops never pay) | `#certificationCoversCrop` | source-verified | pass |
| Premium requires complete records | `#certificationPremiumPct(requireRecords)` | source-verified | pass |
| Alternate milk outlets withhold | `processorOutlet` gate; `MILK_ALTERNATE_OUTLETS` | source-verified | pass |
| Caller cannot set the premium | handlers' price-key rejection/echo | source-verified | pass |
| Rejected sale rolls back audit state | `preAuditState` returns | source-verified | pass |
| Premium is bounded by enrolled acres | `#certificationPremiumPct` | source-verified | fail for livestock (GFA-02) |
| One caught claim affects only itself | `paidPct = fraudCaught ? 0 : premiumPct` | source-verified | fail (GFA-08) |
| Each seeded event is charged once | sale audit vs Night marker | source-verified | fail (GFA-07) |
| Processed goods keep the badge | finished-good branch in `sell_product` | source-verified | fail (GFA-10) |
| Shared crop proration is dimensionally sound | `acres / saleUnits` | source-verified | fail (CER-02) |
| Species-level claim has no per-herd check | no herd argument in `resolveCertificationSale` | source-verified | documented limit (CER-13) |

## Findings

- **GFA-02 (High)** - uncapped livestock premium against a per-acre fee.
- **GFA-07 (Medium)** - the same seeded event can suspend and fine twice after an in-day reinstatement because the sale path writes no yearly audit marker.
- **GFA-08 (Medium)** - one caught claim zeroes the premium for every active certification on the sale.
- **GFA-10 (Medium)** - processed dairy/meat products bypass certification at every outlet.
- **CER-02 (Medium, preserved)** - `min(1, acres / saleUnits)` compares acres to bushels/pounds; `grass_fed` is exempt because livestock premiums ignore sale units.
- **CER-13 (Medium, preserved)** - coverage is species-level and no sale path checks that the source herd is grazing; the catalog description discloses the diet limitation.
