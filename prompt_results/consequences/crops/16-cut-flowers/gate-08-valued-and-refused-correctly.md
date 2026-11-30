# Gate 8 — Valued and refused correctly

Every florist, direct and cull outlet must consume the same persisted grade, vase life and demand-cap truth; no caller label may lift a `cull` lot to `florist_a`.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `settle_florist_demand`, `sell_direct`/`sell_spot` with a lot id, `manage_storage action=hold_flowers`. | `src/farmbench/tools/registry/diversification.ts#settle_florist_demand`, `src/farmbench/tools/registry/market-channels.ts` |
| Registration/availability predicate | Florist tool is a markets action in `M/A/E`; direct channels require a matching unit and accepted grade. | `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/tools/registry/market-channels.ts` |
| Handler | `settleFloristDemand` derives `isCull` from `lot.grade ?? storageQuality.flowerQuality.grade`; named lots in wrong units are refused with `UNIT_MISMATCH_CODE`. | `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand:247`, `src/farmbench/tools/registry/market-channels.ts:501` |
| Engine mutation | Cull lots are left in inventory; partial sales relabel the leftover to cull; cash posts once. | `src/farmbench/engine/flower-enterprise.ts:266` |
| Scheduler/Night caller | Night decay changes the persisted grade that all outlets read next. | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` |
| Persisted state | `lot.grade`, `storageQuality.flowerQuality.grade`, `flowerDemand.settlements`, `market.priceProfiles`. | `src/farmbench/engine/state/storage-state.ts`, `src/farmbench/engine/markets.ts` |
| Observation/alert | Grade, vase life, damage and cull share are disclosed through status and budget views. | `src/farmbench/tools/registry/observability.ts`, `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget` |
| Recovery action | Only `cull` outlet accepts a cull lot; no caller-supplied grade argument exists on any flower sale path. | `src/farmbench/tools/registry/diversification.ts:620` |
| Buyer/disposal gate | Cull excluded from florist, `UNACCEPTED_GRADE` on direct channels, `flower_cull` accepts only cull. | `src/farmbench/tools/registry/market-channels.ts:538`, `src/farmbench/engine/flower-contract.ts#isFlowerLot` |
| Ledger/NAV settlement | Cash = `soldBunches * marketPriceForLot`; caller `priceCents`/`headroomBunches` echoed as `ignoredArgs`. | `src/farmbench/engine/flower-enterprise.ts:256`, `src/farmbench/tools/registry/diversification.ts:620` |

Anti-laundering holds: a caller grade argument is absent from `settle_florist_demand` and is only echoed as ignored on `hold_flowers` (`src/farmbench/tools/registry/storage.ts:1156`); a named ornamental lot cannot enter a non-flower channel by alias (`src/farmbench/tools/registry/market-channels.ts:518`).

**High — grade-blind florist price:** `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand:256` sets `unitPriceCents` from `src/farmbench/engine/markets.ts#marketPriceForLot`, which returns `marketPrice(state, productId)` keyed only on product and unit — not grade. `florist_a`, `florist_b` and `florist_c` lots all settle at the same per-bunch price; the `GRADE_DISCOUNTS` ladder in `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` is used at harvest value (`src/farmbench/engine/crop-quality.ts:830`) and by `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, but not by florist cash. Grade affects cull exclusion only. See F-CF-01.

**Medium — partial sale destroys remaining quality:** `src/farmbench/engine/flower-enterprise.ts:266` regrades leftover bunches of a partly sold lot to `cull` with `damagePct: 100` and zero vase life, counting them as `culledBunches`. A caller can trigger value destruction by requesting fewer bunches than on hand. See F-CF-02.

Verdict: Partially functional. Evidence class: source-verified.
