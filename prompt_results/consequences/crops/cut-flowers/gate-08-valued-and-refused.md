# Gate 8 — Valued and refused correctly

Run identity: seed `1`, ruleset `standard`, standard opening, observability `full`, detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days. Runtime **not re-probed**.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `sell_direct` (`market-channels.ts:466`) with channels `florist_direct` and `flower_cull` (`src/farmbench/catalog/data/markets/markets.json:100-132`), `settle_florist_demand` (`diversification.ts:600`), donation (`community.ts`), processing (`value-added-processing.ts`), forced sale (`market-channels.ts:209`). |
| Registration / availability predicate | Phase `M/A/E` for sales (`registry.ts:844`, `:969`); no state gate on the cull channel. |
| Handler | `directSaleEffectiveGrade`/`finishedGoodSaleGrade` (`market-channels.ts:148-200`), `settledLotPriceCents` (`market-sale-paths.ts:476`), `settleFloristDemand` (`flower-enterprise.ts:470`), `disposeFlowerLot` (`:680`). |
| Engine mutation | Inventory removal/relabel; cash posting; disposal loss. |
| Scheduler / Night caller | Night notices for settlements (`labor-system.ts:534`); no Night sale. |
| Persisted state | Lot `grade`, `storageQuality.flowerQuality`, `storageStructureId`, demand settlements, ledger. |
| Observation / alert | Grade and vase life in `get_inventory` (`observability.ts:342-369`), `FLOWER_SETTLEMENT` notice (`flower-enterprise.ts:1028-1033`), grade ladder in the enterprise view (`:948-951`). |
| Recovery action | Sell earlier, cool, settle within cap, dispose. |
| Buyer / disposal gate | `florist_direct` accepts a/b/c; `flower_cull` accepts only cull; demand path excludes cull; donation/processing/forced sale dispose cull at 25 ¢/bunch. |
| Ledger / NAV settlement | Sale cash and inventory value removal; disposal loss. |
| Exact source symbol | `flower-quality.ts#persistedFlowerSaleGrade` (`:235-250`); `infrastructure-assets.ts#flowerLotHoldingFailed` (`:554`); `grade-discounts.ts#GRADE_DISCOUNTS` (`florist_a 0`, `florist_b 0.08`, `florist_c 0.22`, `cull 0.65`). |
| Evidence class | source-verified; committed-artifact for channel rows and grade haircuts. |

## Correct valuation and refusal (pass)

- **One grade authority.** Every outlet resolves flower grade through `persistedFlowerSaleGrade`: the stamped lot grade first, then the flower-quality snapshot, flooring to `cull` (`flower-quality.ts:235-250`). `sell_direct` uses it for both raw and finished flower goods (`market-channels.ts:148-200`), `settle_florist_demand` uses it plus `flowerLotHoldingFailed` (`flower-enterprise.ts:523-527`), and the cull exits dispose only when it is `cull` (`market-channels.ts:234`, `community.ts:251`, `value-added-processing.ts:64`).
- **Caller labels cannot upgrade.** `hold_flowers` echoes `grade`/`priceCents` as ignored (`storage.ts:1814-1821`); `sell_direct` echoes `grade`/`gradeId`/price aliases as ignored (`market-channels.ts:924-932`); value-added processing preserves the source flower grade instead of the line grade (`value-added-processing.ts:1120-1125`).
- **Cull is refused at the premium demand outlet** with `QUALITY_REFUSED` and `enablingTool: sell_direct` (`flower-enterprise.ts:525-537`), and the cull channel accepts only `cull` (`direct-channels.ts:58-68`).
- **Demand cap is consumed by the same truth.** Headroom is `max(0, cap - settled)` for the crop-year (`flower-enterprise.ts:454-467`), and over-request is refused `CAPACITY_EXCEEDED` (`:508-510`).

## Incorrect valuation and refusal (failures)

1. **The failed-holding cull override is applied at one outlet only.** `settle_florist_demand` resolves `flowerLotHoldingFailed(state, lot) ? 'cull' : persistedFlowerSaleGrade(lot)` (`flower-enterprise.ts:523-527`), but `sell_direct` builds its grade from `persistedFlowerSaleGrade` alone (`market-channels.ts:148-200`). A lot stamped to a failed cooler can therefore still settle through `florist_direct` at its pre-failure premium grade on the same day, while the demand outlet would refuse it. See F16.
2. **Partial settlement keeps the sold value on the leftover lot.** `settleFloristDemand` shrinks the partially taken lot's `quantity`, stamps `grade: 'cull'` and the snapshot, but spreads `...lot`, keeping the original `valueCents` (`flower-enterprise.ts:588-613`). The sold bunches' value was not removed from inventory while their revenue was posted, so NAV counts both; the leftover cull also carries a premium-lot value into `computeNav` (`scoring.ts:771-773`). See F5.
2. **The florist channel premium never reaches cash.** `settledLotPriceCents` returns `min(lot book per unit, grade-adjusted market per unit)` (`market-sale-paths.ts:694-708`). A fresh flower lot is booked at exactly `base × (1 - grade discount)` (`crop-completion.ts:1585-1590`), while the florist channel quote is `base × 1.18 × standing × (1 - grade discount)` (`market-channels.ts:1192-1222`), so the book always binds and the catalog's 18 % premium and any seasonal upside are swallowed; only downside below the book reaches settlement. See F7.
3. **Whole-field and zoned lots of identical grade are valued differently.** Whole-field value is multiplied by `flowerCutHoursValueFactor` (0.5–1, `crop-completion.ts:1583-1590`), zoned value is not (`crop-zones.ts:1385-1390`). Because the sale price is capped by the book, a one-acre whole-field lot realises about two-thirds and a 2-acre-or-more lot half of the zoned lot's cash for the same bunch count and grade. See F7.

## Verdict

**Partially functional.** Grade truth, cull exclusion, caller-label refusal and demand capacity are correctly shared across outlets, but the failed-holding override is not, and book-value capping plus the unprorated leftover corrupt the valuation; the whole-field/zoned value divergence makes identical lots settle differently.
