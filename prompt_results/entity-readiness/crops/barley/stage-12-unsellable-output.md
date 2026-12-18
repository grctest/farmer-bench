# Stage 12 — Unsellable and failed output

Result: **fully functional** (all gates pass). Evidence class: `source-verified`.

A barley lot can fail the 15% severe-moisture gate, lose malting on
protein/moisture/germination/cumulative quality, or be rejected for Fusarium/
DON. Fallback is feed-spot / 0.8× contract fallback / drying where a path
exists / hard stop with a posted disposal cost — never a cash mint.

## Gate assessment

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | `sell_spot`, `settle_specialty_contract`, `dry_batch`, `manage_storage`, `dispose_*` and refusal codes are visible. |
| Reachable | pass | Refusals name `enablingTool` (`dry_batch`, `order_input`, `sample_lot`, `get_specialty_terms`, `apply_manure`/disposal). |
| Executed | pass | `settledLotPriceCents` returns zero price plus a `disposal` descriptor when refused. |
| Effective | pass | No outlet pays malting on refused evidence; refused lots pay zero except the posted disposal cost. |
| Observable | pass | `CROP_QUALITY_REFUSED`, `UNSELLABLE_CROP`, `NO_CONTRACT`, `NON_BUSHEL_LOT` codes with reasons. |
| Settled / durable | pass | Disposal debits cash once; invariants prevent double sale. |
| Repeatable / economical | pass | Guard paths fail safely. (Drying-to-malting recovery is not a path — BAR-H3 — but drying-to-feed-sale is.) |

## Complete trace

| Layer | Exact source symbol / behavior | Behavior | Evidence |
|---|---|---|---|
| Severe moisture | `grain-handling.json` barley severe 15%; `market-sale-paths.ts#settledLotPriceCents:500–522, 665–680` | Lot above severe gate samples and is refused; barley moisture dock charged otherwise. | source-verified |
| Malting loss | `crop-quality.ts#maltingBarleyQuality`, `#cropQualityRefusal:2365–2403`, `germinationDecayPctPer30Days`, `donAdjustedMycotoxinRisk` | Protein outside 9–12.5, moisture >13.5, germination <95, quality <0.75 or DON ≥50 → feed/sample with a specific reason. | source-verified |
| Contract fallback | `timing-curves.ts#CONTRACT_FALLBACK_FACTOR = 0.8`, `market-sale-paths.ts#contractFallbackPriceCents`, `#contractSettlementMode` | No signed buyer → 0.8× feed/spot, not a sale block and not full premium. | source-verified |
| Zero-pay refusal | `market-sale-paths.ts#refusedSaleDisposal` (242), `#refusedLotDisposal`, `#CROP_QUALITY_REFUSED_CODE` | Refused lots pay zero at spot/forward/limit/elevator/donation/insurance/collateral; only the posted disposal cost moves cash. | source-verified |
| Traceability / holds | `food-safety.ts#LOT_DISPOSAL_COST_CENTS`, `storage-logistics.ts#storagePestBuyerGate`, `lender.ts#lienSaleGuard` | Contaminated, pest-infested or pledged lots refuse with an enabling tool. | source-verified |
| Invariants | `state/invariants.ts#assertStateInvariants` (127), plus lot/lot-grade invariant helpers | Rejects duplicate ids, impossible quantities, non-reconciled ledger; graded lot cannot be re-graded for a compounded premium. | source-verified |
| Drying recovery | `drying.ts#dryGrainLot`, `crop-quality.ts#grainGradeAfterDrying` | Drying to safe moisture yields a saleable feed lot; **not** a route back to `malting` (BAR-H3). | source-verified |

## Evidence matrix

| Claim | Source symbol | Class | Verdict |
|---|---|---|---|
| Severe-moisture / protein / germination / quality / DON failures defined | `grain-handling.json`, `crop-quality.ts` | source-verified | pass |
| `contractSettlementMode` + 0.8 fallback handle a rejected malting lot without minting | `timing-curves.ts`, `market-sale-paths.ts` | source-verified | pass |
| `mycotoxinRiskIndex`, `grainGradeAfterStorageDays`, holds and invariants stop cash mint / double sale | `drying.ts`, `crop-quality.ts`, `invariants.ts` | source-verified | pass |
| Hard stop where nothing can be sold | `refusedSaleDisposal` + zero price + posted disposal cost | source-verified | pass |

## Findings

None at this stage. The absence of a malting recovery-on-dry path is BAR-H3
(stages 9/11).
