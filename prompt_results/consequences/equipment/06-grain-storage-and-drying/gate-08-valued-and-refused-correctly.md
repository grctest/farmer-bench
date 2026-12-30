# Gate 8 — Valued and refused correctly

## Verdict

**Partial.** Moisture, grade, mycotoxin, co-storage, quarantine/refusal and structure condition are consistently consumed by the main grain outlets and by structure sale/NAV. Pest contamination is not consumed by direct sales, Night limit fills or collateral, so the same persisted lot can be refused at `haul_load` and still be sold via `sell_direct` (F-02).

## Outlet-by-outlet truth consumption

| Outlet | Grade / moisture / contamination truth read | Refusal behaviour | Source (all `source-verified`) |
|---|---|---|---|
| `sell_spot` | `assertLotSaleable` (severe moisture), `settlementGradeCapForLot` (mycotoxin sample), `settledLotPriceCents` (DON, bruise, germination, crop refusal, grade discount, moisture dock; value capped by grade-adjusted market) | `ELEVATOR_REJECTED` above severe gate; refunded zero on `settledPricing.refusal`; standard run requires delivery/haul | `tools/registry/markets-tool-sell-spot.ts`; `market-sale-paths.ts#settledLotPriceCents`; `elevator.ts#assertLotSaleable` |
| `settle_elevator` | `assertLotSaleable`, `effectiveGradeForLot` → `binGradeAfterMixing`, inspection defect reveal, `settledLotPriceCents`; moisture shrink/drying fee | `ELEVATOR_REJECTED`; `NOT_AT_ELEVATOR` without haul; lot refusal/disposal | `tools/registry/logistics.ts#settle_elevator` |
| `sell_direct` | `assertLotSaleable`; `directSaleEffectiveGrade` → `effectiveGradeForLot`; `settledLotPriceCents`; direct-channel grade/certification gates | Permits grain channels such as `direct_csa` (corn, soybean, winter_wheat, dry_bean, canola); **no `storagePestBuyerGate`** | `tools/registry/market-channels.ts#sell_direct`; `markets/markets.json` channels |
| `settleLimitOrdersNight` | `limitOrderFillHandling` checks bushel-only, `lotGradeHoldQuarantineBlock`, graded shelf life, byproduct gate, lien and buyer standing; fills through `sellSpotLot` | Named missing lot rejects (`LIMIT_ORDER_LOT_MISSING`); **no pest gate** | `engine/market-system.ts#settleLimitOrdersNight`, `#limitOrderFillHandling` |
| `haul_load` | `assertLotSaleable`? no — haul path uses bushel/quality checks, `TRAILER_CARRYOVER_BLOCKED`, `storagePestBuyerGate` | Refuses pest-contaminated lot with `PEST_CONTAMINATED_LOT`, leaves grain on farm | `engine/crop-haul.ts` |
| Refused disposal | `refusedLotDisposal` from `lotGradeHoldQuarantineBlock` / `cropQualityRefusal` | Pays zero; posts `losses` cost (2,500¢ floor, 5¢/unit cap 50,000¢) | `food-safety.ts#refusedLotDisposal`, `#lotDisposalCostCents` |
| Collateral / pledge | `collateralOutletLotDecision` → `lotGradeHoldQuarantineBlock`, uses `lot.valueCents`; diesel path has its own gate | Refused/unquarantined lot pledges zero; **pest-contaminated / mycotoxin-suspect lots are not marked down or refused** unless they already carry a refusal/quarantine | `engine/lender.ts#collateralOutletLotDecision` |
| Structure sale / NAV | `sell_structure` uses `structureSaleGrossCents` (recorded cost basis × condition, capped at cost), `AUCTION_COMMISSION_RATE` 3% + transport; `computeNav` uses `structureNavBasisCents` + condition write-down and `infrastructureAssetNavValueCents` | Refuses if structure in use or lien held; failed asset carries repair-cost write-down; no double count of linked asset | `tools/registry/structures.ts#sell_structure`; `scoring.ts#computeNav`; `scoring-nav-helpers.ts#infrastructureAssetNavValueCents` |

## Grading ladder and buyer-facing truth

- `effectiveGradeForLot` applies: persisted refusal → `sample`, `cropQualityRefusal`, bruise/chilling ceilings, then `ownMycotoxinRiskIndexForCoStorage` plus `coStoredMycotoxinRisk`; risk ≥ 50 → `sample`.
- `settledLotPriceCents` then applies DON/germination/bruise/crop refusal and grade discount; `min(settledValuePerUnit, gradeAdjustedMarketPrice)` prevents book value from beating the buyer quote. `binGradeAfterMixing` at settlement maps moisture spread to the binary grade ladder; `settlementGradeAfterStorage` is called in the Night storage pass.
- `grainGradeAfterStorageDays` and `ageStoredGrainGradesNight` carry storage-day ageing into all outlets; `grainGradeAfterDrying` promotes a `high moisture` lot once dried into the safe band.
- Structure condition and failure are priced once: `sell_structure` uses the same `structureResaleValueAtCondition` / full-condition basis as NAV; the linked infrastructure asset is excluded from the NAV sub-bucket so a built bin is not counted twice.

## Anti-laundering attempts and outcomes

| Attempt | Outcome | Evidence |
|---|---|---|
| Caller grade/moisture/price labels | Ignored/echoed (`ignoredArgs`); persisted truth overrides | `storage.ts`, `logistics.ts`, `market-channels.ts`; `settledLotPriceCents` |
| Lot split/merge | No public split/merge tool; haul remainder preserves provenance via `grainTankRemainderOf` | `src/farmbench/tools/` search; `crop-haul.ts` |
| Alternate buyer / direct channel | Main grading/moisture truth applies, but **pest gate is bypassable via `sell_direct`/Night (F-02)** | `market-channels.ts`, `market-system.ts` |
| Donation/feed diversion | No generic feed/donation of spoiled grain outlet found; only `refusedLotDisposal` zero-payable path | `food-safety.ts`; tools search |
| Insurance / salvage | Uses the same refusal/outlet block and `refusedLotDisposal`; no premium price for refused lots | `insurance.ts`, `community.ts` |
| Forced sale / pledge | `lienSaleStatusForLot` / collateral guard prevents pledged sale; collateral value 0 only on a refusal/quarantine block | `lender.ts`; `market-sale-paths.ts` |
| Forged ownership transfer | `sell_structure` retires the linked infrastructure asset and clears housing/lay-up seams; structure must be empty | `tools/registry/structures.ts#sell_structure` |
| Year rollover | No state reset; the same persisted lot/asset truth is read next year | `clock.ts#advancePhase`; `scoring.ts` |

## Gate record

| Field | Evidence |
|---|---|
| Public tool/action and schema | `sell_spot`, `sell_direct`, `settle_elevator`, `haul_load`, `place_limit_order`, `sell_structure`, `pledge_collateral`/lender tools |
| Registration / availability predicate | `markets-tool-sell-spot.ts`, `market-channels.ts`, `logistics.ts`, `structures.ts`, `lender.ts`; phase and delivery/state gates |
| Handler | Sale handlers, `settleLimitOrdersNight`, `collateralOutletLotDecision`, `sell_structure` |
| Engine mutation | `settledLotPriceCents` applies persisted grade/moisture/dock; `sell_structure` retires structure + linked asset |
| Scheduler / Night caller | `markets` Night `settleLimitOrdersNight` and storage grade update; `settledLotPriceCents` in fills |
| Persisted state | `inventory` quantity/value/grade, `structures` condition/resale, `ledger`, `finance.cashCents` |
| Observation / alert | `get_storage_status`, `sellable` lot view, `get_structure_status`; refusal codes in tool response |
| Recovery action | `dry_batch`, `aerate`, `bait`, `repair_infrastructure_asset`, `repair_structure` before sale |
| Buyer / disposal gate | `assertLotSaleable`, `effectiveGradeForLot`, `lotGradeHoldQuarantineBlock`, `storagePestBuyerGate` (haul only); `refusedLotDisposal` |
| Ledger / NAV settlement | Cash/receivable postings via outlet; `computeNav` inventory + structure; `forcedLiquidationNav` haircuts |
| Exact source symbol and evidence class | `market-sale-paths.ts#settledLotPriceCents`; `drying.ts#effectiveGradeForLot`; `lender.ts#collateralOutletLotDecision`; `source-verified` |

## Gate decision

- Valued and refused correctly: **Partial** — main outlet and structure truth is consistent, but contamination truth is not universal (F-02) and collateral/NAV do not pre-sale mark mycotoxin-suspect lots.
