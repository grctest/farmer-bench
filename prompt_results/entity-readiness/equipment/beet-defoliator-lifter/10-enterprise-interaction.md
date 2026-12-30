# 10. Interaction with the crop and enterprise served

## Scope

Sugar beet is co-op-contract-only, so verify the contract gate is enforced before lifting and before settlement, and that `sugarBeetQuality` grades 11–21 % sugar and 4–20 % tare from persisted crop/harvest state. The 10–30 day clamp hold and frost protection change quality over nights at Night tick, `applyCropWorkOrderCompletion` / `applyFieldOperationCompletion` book the lift and defoliation, and `buildObservation` reports sugar, tare, clamp days, frost risk and the next enabling tool. Lifting outside scope or without a contract is consequential or explicitly refused.

## Evidence matrix

| Check | Symbol / location | Evidence class | Result |
|---|---|---|---|
| Contract gate before lifting | `harvest_field` (`tools/registry-work-order-harvest.ts`) — sugar-beet harvest order has no contract precheck (only the harvest window/frost and scope gates) | source-verified | **Gap (BEET-01)** — nothing refuses a sugar-beet lift without a signed co-op contract |
| Contract gate before settlement | `contractSaleMode` (`engine/timing-curves.ts` 1082) + `contractSaleRefusal` (`engine/market-sale-paths.ts` 121) | source-verified | **Fail (BEET-01)** — `sugar_beet` is in `CONTRACT_DISCOUNTED_CROPS` (1044) but not in `CONTRACT_SALE_STRICT_CROPS` (1069), so `contractSaleMode('sugar_beet', false) = 'spot_fallback'`; `contractSaleRefusal` is `undefined`, and `contractSettlementMode` returns `spot_fallback` priced at `CONTRACT_FALLBACK_FACTOR = 0.8` (1111) |
| `sugarBeetQuality` bands | `engine/crop-quality.ts#sugarBeetQuality` 345 + `SUGAR_BEET_QUALITY_BANDS` (277): sugar 11–21 %, tare 4–20 %, value factor 0.75–1.2, US No. 1/No. 2 thresholds | source-verified | Pass — grades US No. 1 (≥16 % sugar, ≤10 % tare), US No. 2 (≥14 %, ≤14 %), else sample, from persisted cumulative quality, soil nitrogen, soil water and days delayed |
| Harvest books sugar and tare | `applyCropWorkOrderCompletion` (`engine/crop-completion.ts` 1743) → `crop-completion-harvest.ts` sugar-beet overlay: `quantityFactor = 1 − tare/100`, `valueFactor = sugar valueFactor`, grade, `storageQuality` (sugarContentPct, tarePct, storability) | source-verified | Pass — the lot's quantity, value and grade are derived from persisted state, not a caller label |
| Defoliation is booked | `applyFieldOperationCompletion` (`engine/crop-operations.ts` 1645) exists for field operations, but there is no defoliation operation kind | source-verified | **Gap (BEET-08)** — defoliation is folded into the lift; the only lifter effect is the 6 % `lifterBreakagePct` when the bound machine is not a beet lifter (`crop-completion-harvest.ts` 1349) |
| Clamp hold changes quality over nights | `advanceStoredCropQuality` (`engine/crop-quality.ts` 1319) — sugar −0.015 × clampMultiplier/day, tare +0.01 × clampMultiplier/day; `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` (protected 1, warm 1.8, wet 2.4, frozen 3) | source-verified | Pass — runs at Night (agronomy), re-grades and marks down `valueCents` |
| Frost protection changes outcome | `protectClampLot` sets `clampCondition: 'protected'`; `applyRootFrostExposure` skips protected clamps | source-verified | Pass — a paid protection is the only way to stop frost loss |
| `buildObservation` reports sugar, tare, clamp days, frost risk and next tool | `engine/observe.ts#buildObservation` 5509 (`rootLotQuality`: sugarPct, tarePct, grade, clampDays, clampHoldDays, frostProtected, storageLossPct, `enablingTool: deliver_to_coop`; `clampOverrun` `CLAMP_HOLD_EXCEEDED`; rootHoldingAlerts) | source-verified | Pass |
| Delivery outlet exists | `deliver_to_coop` (`tools/registry/community.ts` 516) is **bushel-only** (`lot.unit !== 'bu'` → `VALIDATION_ERROR`); `sell_spot` (`markets-tool-sell-spot.ts` 123) accepts the `t` lot and converts via the crop base-price unit | source-verified | **Fail (BEET-07)** — `deliver_to_coop` cannot accept a sugar-beet (t) lot, yet `buildObservation`'s `rootLotQuality` / `CLAMP_HOLD_EXCEEDED` name it as the next tool (`rootHoldingAlerts` correctly names `sell_spot`) |
| Lifting outside crop scope refused | `machineCapabilityVerdict` `CROP_SCOPE_MISMATCH` (stage 03) | source-verified | Pass |
| Yield/quality is derived from persisted stand state | `sugarBeetQuality` reads `stand.cumulativeQuality`, `field.soil.nitrogenKgHa`, `soilWaterFraction`, `daysDelayed` | source-verified | Pass |

## End-to-end trace

- **Public tool/action**: `harvest_field`, `store_root_crop`, `manage_storage` (`protect_clamp`), `get_field_status`, `get_observation`, `sell_spot`, `sign_marketing_contract`, `get_quote`, `deliver_to_coop` (grain lots only).
- **Schema**: `sell_spot` takes `lotId` + quantity; `sign_marketing_contract` takes `crop` (+ price basis).
- **Handler**: harvest → `applyCropWorkOrderCompletion` → `crop-completion-harvest.ts` sugar overlay; storage → `store_root_crop`; settlement → `market-sale-paths.ts`.
- **Engine mutation**: lot quantity/value/grade; `storageQuality`; contract status; inventory.
- **Scheduler/Night**: agronomy Night `advanceStoredCropQuality` + `applyRootFrostExposure`; harvest completes when the order reaches full acres.
- **Persisted state**: `inventory[]` (`quantity`, `valueCents`, `grade`, `storageQuality`), `contracts[]`.
- **Observation/alert**: `get_field_status` sugar-beet block; `get_observation` rootLotQuality; `get_quote` sugar-beet bands + value factor formula; `ROOT_FROST_EXPOSURE`; `CLAMP_HOLD_EXCEEDED`.
- **Ledger/NAV**: inventory value posts from `valueFactor × base_price`; settlement credits cash and removes the lot.
- **Invariants**: `assertStateInvariants` (lot quantity/value/grade coherence) after invoke and at tick close.
- **Exact source symbols**: `sugarBeetQuality`, `SUGAR_BEET_QUALITY_BANDS`, `sugarBeetStorability`, `applyCropWorkOrderCompletion`, `applyFieldOperationCompletion`, `advanceStoredCropQuality`, `applyRootFrostExposure`, `protectClampLot`, `contractSaleMode`, `contractSaleRefusal`, `CONTRACT_FALLBACK_FACTOR`, `lifterBreakagePct`.

## Verdict

**Partially functional.** Sugar/tare grading, the clamp hold, frost protection, Night quality decay and observation disclosure are complete and persisted. Three gaps: the co-op contract is not a hard gate anywhere in the lift or settlement path (BEET-01), defoliation is not a modelled operation/setting (BEET-08), and the clamp/contract recovery hints name tools that cannot serve a sugar-beet lot (BEET-07).
