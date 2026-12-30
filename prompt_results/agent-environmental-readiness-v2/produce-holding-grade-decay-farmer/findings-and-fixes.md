# Findings and fixes

Re-derived on 2026-12-29 from the current tree for `prompts/environmental-prompts/74-produce-holding-grade-decay-farmer.md`.

Evidence: `source-verified` (current `src/` + `lat.md`) and `runtime-probed` (fixed seed 1, outputs under `probes/`).

## Findings (severity-ranked)

### F1 — High — Strict-contract produce refusal returns `HARNESS_ERROR`

- Outlet path: `src/farmbench/engine/market-sale-paths.ts#NO_CONTRACT_CODE` (`'NO_CONTRACT'`, line 31) → `noContractRefusal` (line 111) → `settledLotPriceCents`.
- `pumpkin` and `potato` are `CONTRACT_SALE_STRICT_CROPS` (`timing-curves.ts`), so an unsigned lot hits this refusal on `sell_spot` and `sell_direct`.
- `'NO_CONTRACT'` is not in `src/farmbench/tools/tool-codes.ts`, so the dispatcher converts it to `HARNESS_ERROR`:
  `"tool sell_spot returned unregistered result code NO_CONTRACT"` (`probes/probe-profit.seed1.out` → `unsignedReachability`).
- Fix: add `'NO_CONTRACT'` to the `ToolResultCode` union in `src/farmbench/tools/tool-codes.ts` (or replace `NO_CONTRACT_CODE` with an already-registered refusal code), and change `noContractRefusal`'s `enablingTool` from the phantom `'sign_forward_contract'` to `'sign_marketing_contract'`.

### F2 — High — Whole-cent rounding erases the storage dock below ~12.5% loss

- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`: `settledValueCentsPerUnit = Math.round(valueCents / quantity)` and `applyStorageCap = Math.round(gradeAdjustedMarketPriceCents × (1 − storageDock))`.
- At the 4 c/lb pumpkin quote, loss 0.00–0.125 all settle at 4 c/lb; only `>= 0.13` drops to 3 c/lb (`probes/probe-profit.seed1.out` → `roundingTable`). A 7-night in-band hold (11% loss, NAV written down 11%) sells at the fresh price.
- Fix: apply the dock to the whole payment in cents (quantity × price × (1 − storageDock)) instead of rounding a per-unit price, or price in tenths of a cent for low-priced produce.

### F3 — Medium — `get_storage_status` has no produce section

- `src/farmbench/tools/registry/observability.ts#getStorageStatus` builds `grainLots`, `rootLots`, `flowerLots` only. The pumpkin lot only appears in `grainLots` via `preSaleStorageRiskView` with grain-only fields (`moisturePct: null`, `wetHoldingHours: 0`, `mycotoxinRiskIndex: 0`, `siloHeatingRisk: false`) and no holding window, temp/RH, chilling or projection (`probes/probe-orientation.seed1.out` → `storageStatusReadout`).
- Fix: add a `produceLots` block built from `produceHoldingWindowStatus` + `produceHoldingLoss` (same helpers the Night writer uses), and filter produce lots out of `grainLots` (`preSellStorageRiskView` is grain-oriented).

### F4 — Medium — Observation exposes no projected produce grade (and no elapsed holding hours)

- `src/farmbench/engine/observe-views-slices.ts#grainStorageView` produce branch exposes `storageLossPct`, `holdingTempC`, `holdingRhPct`, `elapsedHoldingDays`, `holdingWindowDays`, `holdingWindowExceeded` but no `projectedGrade`/`projectedLossPct`/`elapsedHoldingHours` (`probes/probe-orientation.seed1.out` → `observationHasProjectedProduceGrade: false`, `observationHasHoldingHours: false`).
- The only projection lives in the mutating `hold_produce` response (`src/farmbench/tools/registry/storage.ts` order 26.6).
- Fix: compute and publish `projectedGrade`, `projectedLossPct`, `elapsedHoldingHours`, `holdingWindowHours` in the produce row via `produceHoldingLoss` and `produceHoldingWindowStatus`, and keep `hold_produce`'s response as the write-side echo.

### F5 — Medium — Produce holding condition is free and defaults to the optimum

- `src/farmbench/tools/registry/storage.ts` `hold_produce` (order 26.6) accepts any finite physical temperature/RH; there is no cooling asset or energy cost, and no weather coupling. `docs/issue-registry.json` already records this as PK-02.
- `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay` (lines 1201–1205) stamps the catalog midpoint (11.5 C / 72.5 %) on every harvested produce lot, so a farmer who never records conditions still holds at the optimum regardless of the day's weather.
- Fix: gate in-band readings/decay on an owned cooling asset (e.g. `POSTHARVEST_LINES.hydro_cooler`/`forced_air_cooler` line or cold-storage structure) with a nightly energy cost; otherwise resolve the ambient holding temperature from `weatherForRunDay` (and stop stamping the midpoint at harvest).

### F6 — Medium — Rotted produce is a dead end

- `rotted` is in `src/farmbench/engine/food-safety.ts#UNSOUND_LOT_GRADES`; every outlet refuses it with `UNSOUND_LOT` and `enablingTool: 'sample_lot'` (`probes/probe-profit.seed1.out`).
- `sample_lot` (`markets-specialty.ts:632`) only stamps specialty identity evidence; it cannot clear the grade, and no crop-lot disposal tool exists (only finished-good, egg and residue disposals).
- Fix: add a crop-lot disposal action (mirroring `postharvest.ts#disposeExpiredGradedLot`) or make `UNSOUND_LOT`'s `enablingTool` point at it; or let a `sample_lot` sampling of the affected bin clear a rot label to a salvage grade with a documented haircut.

### F7 — Medium — Direct channels mislabel the produce sale unit (`bu`) and misprice CSA labour

- `src/farmbench/engine/direct-channels.ts#channelSaleUnit` defaults to `'bu'`; `catalog/data/markets/markets.json` only declares `sunflower: 'lb'` for the direct channels.
- `sell_direct` returns `channelUnit: "bu"`, `saleUnit: "bu"`, `counterKey: "direct_local:pumpkin:bu:…"` and skips unit validation of the lot (`probes/probe-profit.seed1.out`).
- On `direct_csa` (labour 1.5 min/unit) a 500 lb sale posts `labourCents: 22500` against `revenueCents: 2000` → net −20,500 c.
- Fix: add `"pumpkin": "lb"` to `unit_by_crop` for `direct_local`, `direct_csa`, `food_hub`; make `channelSaleUnit` default from the crop catalog's sale unit and refuse a mismatched lot unit in `sell_direct`.

### F8 — Low — `produceHoldingLoss` returns grade `chilled` at zero holding hours

- `src/farmbench/engine/crop-quality.ts#produceHoldingLoss` (lines 856–886): `chilled` is `tempC < temperature.min` with no `timeFactor > 0` gate, so `hold_produce` on day 0 with a 4 C reading returns `projectedGrade: 'chilled'` and `lossPct: 0` (`probes/probe-profile.seed1.out` → `chilled4C72_5RH` at `hours: 0`).
- Fix: gate `chilled` (and the `chilled` grade) on `chillingPct > 0` / `timeFactor > 0`.

### F9 — Low — No produce holding-window alert

- `src/farmbench/engine/observe.ts` builds `v6.rootHolding` from `rootHoldingAlerts`; there is no produce counterpart. `grainStorageView` `alerts` only emits `root-storage-window`.
- In the probe the lot reached `holdingWindowExceeded: true` with zero produce/holding alert codes (`probes/probe-orientation.seed1.out` / `probes/probe-decay.seed1.out`).
- Fix: add `produceHoldingAlerts` beside `rootHoldingAlerts` (`crop-quality.ts:441`), wire it into `observe.ts` (`v6`) and `grainStorageView` `alerts`.

### F10 — Low — Produce Night decay is value-only (quantity never shrinks)

- `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` produce branch (lines 1507–1518) scales `valueCents` by `keep` but leaves `quantity` unchanged, unlike the root/grain paths.
- Fix: shrink `quantity` by `keep` (and value consistently) or stamp a `quantityLossPct` so haul and harvest-summary reads agree.

### F11 — Low — Pre-existing grade ladder (`B`/`C`) is unreachable from the Night path

- `produceHoldingLoss` only emits `chilled` or `rotted`; the `0.10 → B` / `0.25 → C` tiers live only in `postharvest.ts#postharvestProduceGrade` (post-harvest line). A held lot cannot show a `B` grade.
- Fix: unify the grade ladder in one helper used by both `produceHoldingLoss` and `postharvestProduceGrade`.

### F12 — Low — Docs omit the produce holding path in the crops narrative

- `lat.md/crops.md#Crop quality and rotation memory` cites grain/root/sugar-beet quality but not `produceHoldingLoss`, `produceHoldingProfileForCrop`, `produceHoldingWindowStatus` (only `lat.md/crop-operations.md` mentions `produceHoldingLoss`).
- Fix: add a one-paragraph produce holding sentence to `lat.md/crops.md` and a `produce` handling-class note to `lat.md/catalog-domains.md`.

### F13 — Info — Limit orders refuse lb produce lots

- `place_limit_order` returns `NON_BUSHEL_LOT` for a lb pumpkin lot (`probes/probe-profit.seed1.out` → `outletReachability.limitOrder`). This is the intended bushel-only gate, not a bug; it means produce has only `sell_spot` and `sell_direct` reachable.

### F14 — Info — Only `pumpkin` has a produce handling profile

- `grain-handling.json` has exactly one `produce` profile (`pumpkin`), and `catalog/data/crops/` has no other vegetable/fruit crop (`probes/probe-profile.seed1.out`). The lens is effectively single-crop in this build.

## Resolved since the matching audit

- Decay is written to the lot (`advanceStoredCropQuality` produce branch) — verified at Night.
- `produceHoldingProfileForCrop` selects the catalog `produce` profile, not a caller label.
- `harvestQualityOverlay` stamps produce handling quality with catalog-anchored defaults and chilled/heat/dry/wet channels in `produceHoldingLoss`.
- The cool-clamp effect is real: in-band holding preserves the sound grade through the window; warm decays the lot.
- Settlement does apply the grade discount and storage dock (chilled → 2 c/lb) through `settledLotPriceCents`.

## Notes

- Prior report contents were replaced: this run re-derives findings from the current tree and seed-1 probes only.
- Implementation pass on 2026-12-30 changed `src/`, tests, catalogs and `lat.md/`; see the Implementation status table below.

## Implementation status

All findings were implemented at the root cause and covered by the targeted regression test file
`tests/unit/produce-holding-readiness.test.ts` (run on 2026-12-30).

| ID | Severity | Status | Files / symbols | Targeted evidence |
|---|---|---|---|---|
| F1 | High | Implemented and verified | `src/farmbench/tools/tool-codes.ts` (`TOOL_RESULT_CODE_LITERALS`, `DOMAIN_REJECTION_CODES`), `src/farmbench/engine/market-sale-paths.ts#noContractRefusal` | `produce-holding-readiness.test.ts` → `unsigned strict-contract refusal is a registered domain code` (NO_CONTRACT registered; `enablingTool: sign_marketing_contract`) |
| F2 | High | Implemented and verified | `src/farmbench/engine/market-sale-paths.ts` (`SettledLotPrice.totalPayableCents`, `settledLotPriceCents`, `settledLotPaymentCents`), `src/farmbench/engine/markets.ts#sellSpotLot` (`totalProceedsOverrideCents`), `markets-tool-sell-spot.ts`, `market-channels.ts` | `produce-holding-readiness.test.ts` → `0.11 loss on 4 c/lb settles a docked whole-payment total` (price 4, total 17800, partial 500 lb = 1780) |
| F3 | Medium | Implemented and verified | `src/farmbench/tools/registry/observability.ts#getStorageStatus` (`produceLots`; produce excluded from `grainLots`) | `produce-holding-readiness.test.ts` → `get_storage_status reports produceLots and excludes them from grain lots` |
| F4 | Medium | Implemented and verified | `src/farmbench/engine/observe-views-slices.ts#grainStorageView` (produce `elapsedHoldingHours`, `holdingWindowHours`, `projectedLossPct`, `projectedGrade`, `holdingConditionSource`), `src/farmbench/engine/observe.ts#StorageObservation` | `produce-holding-readiness.test.ts` → `observation row publishes projected grade and holding hours` |
| F5 | Medium | Implemented and verified | `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay` (no midpoint stamp), `#advanceStoredCropQuality` (ambient fallback), `#ambientProduceHoldingConditions`; `src/farmbench/tools/registry/storage.ts#hold_produce` (`COOLING_REQUIRED`, `enablingTool: build_postharvest_line`) | `produce-holding-readiness.test.ts` → `a below-ambient hold is refused without a cooler and accepted with one` |
| F6 | Medium | Implemented and verified | `src/farmbench/engine/food-safety.ts#lotGradeHoldQuarantineBlock` (`dispose_refused_lot`, `get_food_safety_status`), new `src/farmbench/tools/registry/storage.ts#dispose_refused_lot` using `disposeRefusedLot` | `produce-holding-readiness.test.ts` → `rotted lot points at the disposal tool and can be disposed` |
| F7 | Medium | Implemented and verified | `src/farmbench/catalog/data/markets/markets.json` (`pumpkin: lb`), `src/farmbench/engine/direct-channels.ts#channelSaleUnit` (crop-catalog fallback), `src/farmbench/tools/registry/market-channels.ts#sell_direct` (crop unit + unit-aware labour) | `produce-holding-readiness.test.ts` → `sell_direct books pumpkin in lb and does not bill per-pound labour` |
| F8 | Low | Implemented and verified | `src/farmbench/engine/crop-quality.ts#produceHoldingLoss` (chilled gated on `timeFactor > 0`) | `produce-holding-readiness.test.ts` → `zero-hour cold read does not project a chilled grade` |
| F9 | Low | Implemented and verified | `src/farmbench/engine/crop-quality.ts#produceHoldingAlerts`; `src/farmbench/engine/observe.ts` (`v6.produceHolding`); `observe-views-slices.ts#grainStorageView` (`alerts`) | `produce-holding-readiness.test.ts` → `holding-window alert fires once the produce window passes` |
| F10 | Low | Implemented and verified | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` produce branch (quantity shrinks with value on `keep`) | `produce-holding-readiness.test.ts` → `Night decay shrinks quantity and steps the B grade at 0.11 loss` |
| F11 | Low | Implemented and verified | `src/farmbench/engine/crop-quality.ts#produceGradeForLoss` shared ladder (`B` ≥ 0.10, `C` ≥ 0.25, `rotted` ≥ 0.35); `src/farmbench/engine/postharvest.ts#postharvestProduceGrade` consumes it | `produce-holding-readiness.test.ts` → `Night decay shrinks quantity and steps the B grade at 0.11 loss`; `crops-pumpkin.test.ts` PF-PUMPKIN-01 (14-day loss now `B`) |
| F12 | Low | Implemented | `lat.md/crops.md#Crop quality and rotation memory`, `lat.md/catalog-domains.md` | Documentation anchors verified against exports (no runtime test) |
| F13 | Info | Documented (no change) | `src/farmbench/tools/registry/markets.ts` `place_limit_order` (`NON_BUSHEL_LOT` bushel-only gate) | Intended behaviour; `produce-holding-readiness`/probe output retained |
| F14 | Info | Documented (no change) | `src/farmbench/catalog/data/grain-handling.json` (`pumpkin` only produce profile) | Single-crop build scope recorded in README/catalog-domains |

### Behaviour changes recorded for the report

- **Quantity shrink (F10):** the Night produce writer now shrinks `quantity` with `valueCents`. A re-run of `probe-profit.seed1.ts` therefore refuses a full-lot sale that names the pre-shrink 5,000 lb quantity (`INVALID_SALE`); an agent must read the lot's current quantity from the observation. The stored probe evidence was not rewritten.
- **Grade ladder (F11):** an in-band 14-day hold now grades `B` (0.22 loss) rather than `rotted`; `rotted` remains reachable at ≥ 0.35 (warm hold). `crops-pumpkin.test.ts` PF-PUMPKIN-01 expectation was updated to `B`.
- **Harvest default (F5):** `harvestQualityOverlay` no longer stamps the catalog midpoint; the Night pass falls back to ambient weather until `hold_produce` records a condition.
