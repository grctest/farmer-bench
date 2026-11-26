# Stage 11 — Storage: ideal conditions, rot by condition, spoilage-to-price

Cure/storability originate at harvest and age at Night into grade/price, but there is no cellar condition state or tool, so 4–10 °C / 90–95% RH are advisory data and warm/wet holding cannot accelerate rot — and stored root lots are shrunk twice per night.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| Cellar/cure clock exists | source-verified | FAIL (no condition clock) | `curingDays` only a field on `storageQuality` (`storage-state.ts:66`); catalog temps/RH read only in `storage.ts:1489-1491` as output data |
| `potatoCureOutcome` + `advanceStoredCropQuality` drive storability 0.45–0.95, 1–12%/30 d | source-verified | PASS | `crop-quality.ts#potatoCureOutcome:111-116`, `#advanceStoredCropQuality:465-511` (monthly loss clamp 0.01–0.12) |
| `store_root_crop` places lot in capacity-checked root structure | source-verified | PASS | `storage.ts#storeRootCrop:1330-1501` (root profile, unit/capacity/storability checks, `build_root_storage` enabling) |
| Warm/wet holding accelerates rot; poor cure pushes US No.1→No.2/sample | source-verified | FAIL | `advanceStoredCropQuality` uses only elapsed days × storability; no temperature/humidity input; regrade `regradedRootGrade` is loss-driven only (`:494-500`) |
| `binMixingSpoilageShare`/`siloHeatingRisk` only where they genuinely apply | source-verified | PASS | `drying.ts:236-256` root branch; `market-system.ts:323-350` wet-bin gate excludes root lots (no `wetHoldingLimitHours`) |
| Spoilage flows into `settledLotPriceCents` | source-verified | PASS | nightly shrink updates lot `quantity`/`valueCents` (`crop-quality.ts:503-506`; `market-system.ts:367-372`); `settledLotPriceCents` reads lot value capped at graded quote |
| Double nightly shrink on stored root lots | source-verified | FAIL (defect) | `agronomy.ts:1365` (`advanceStoredCropQuality`) AND `market-system.ts:319-377` (`grainNightShrinkLoss` root branch `drying.ts:246-256`) both run each night (`tick.ts:26-42`) |

## Full trace

- **Public tool/action + exact schema.** `store_root_crop` (`storage`, M/A/E, `lotId`, `structureId`), `manage_storage`, `build_root_storage`, `get_storage_status`, `sample_lot`. Schema at `storage.ts:1330-1337`; opportunity advertises `store_root_crop` (`profit-opportunities.ts:63`).
- **Registration/availability predicate.** Unique registration; handler enforces root handling class, root weight unit, storability record, structure existence/capacity with `CAPACITY_EXCEEDED`/`NO_ROOT_QUALITY` and enabling tool `build_root_storage` (`storage.ts:1348-1456`).
- **Handler.** `storeRootCrop` validates and stamps `storageStructureId` on the lot, echoing ideal temp/RH and delivery slots (`storage.ts:1460-1500`). No argument sets actual cellar temperature/humidity.
- **Engine mutation.** Night Pass A: `advanceStoredCropQuality` computes `monthlyLoss = clamp((1-storability)*30, 0.01, 0.12)`, `targetLoss = 1-(1-monthlyLoss)^(elapsed/30)`, reduces `quantity`/`valueCents`, regrades root lots (`crop-quality.ts:484-507`). Night Pass B: market-system applies `grainNightShrinkLoss` to every root-unit lot (0.1%/night in `binSpoilageLossByUnit`) and posts a `storage` ledger debit (`market-system.ts:319-395`).
- **Scheduler/Night caller.** Both passes run in one nightly `runTick:80` (agronomy at index 4, markets at index 10 of `CANONICAL_SYSTEM_ORDER:26-42`).
- **Persisted state + invariants.** `lot.storageQuality`, `lot.storageStructureId`, `lot.quantity`, `lot.valueCents`, `lot.grade`; invariants validate storage compatibility/occupancy (`state/invariants.ts:370-420`) and safe quantities.
- **Observation/alert.** `get_storage_status` echoes catalog ideal conditions; `observe-views.ts:305,406` offers `store_grain`/`sell_spot` enabling tools; root-holding alerts (`crop-quality.ts#rootHoldingAlerts`) name `sell_spot` when the 7–14 d window is exceeded.
- **Ledger/NAV settlement.** Both shrink passes reduce inventory NAV; market-system posts `storage` ledger debit (`market-system.ts:384-395`); sale price is lower of lot value and graded quote.
- **Exact source symbols.** `engine/crop-quality.ts#potatoCureOutcome#advanceStoredCropQuality#rootHoldingWindowStatus#rootHoldingAlerts`, `engine/storage-logistics.ts#binMixingSpoilageShare#siloHeatingRisk`, `engine/drying.ts#grainNightShrinkLoss`, `engine/market-system.ts#createMarketSystem`, `engine/agronomy.ts#createAgronomySystem`, `tools/registry/storage.ts#storeRootCrop`, `catalog/data/grain-handling.json` (potato profile).
- **Evidence class.** Source-verified; catalog conditions committed-artifact; runtime not re-probed.

## Gate notes

Exposed/Reachable/Executed PASS. Effective PARTIAL (storability live; no condition-based rot; double shrink). Observable PARTIAL. Settled FAIL on durability of single-writer shrink. F-02 (Critical), F-03 (High).

## Stage verdict

**Partially functional.** Storability and Night aging are real, but cellar condition is unimplemented and stored lots are shrunk twice per Night.
