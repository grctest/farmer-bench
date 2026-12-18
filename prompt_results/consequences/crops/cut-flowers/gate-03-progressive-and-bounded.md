# Gate 3 — Progressive and bounded

Run identity: seed `1`, ruleset `standard`, standard opening, observability `full`, detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730 for stand carry-over). Runtime **not re-probed**.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | Repeated `harvest_field` (one per window), `manage_storage` `hold_flowers`, `end_phase`/`end_day` Night passes, `settle_florist_demand`, `sell_direct`. |
| Registration / availability predicate | Phase-gated entries in `TOOL_REGISTRY` (`registry.ts:844`, `:969`); cuts bounded by the catalog plan. |
| Handler | `applyFlowerHarvestCompletion` (`crop-completion.ts:1380`), `harvestZone` (`crop-zones.ts:1229`), `advanceFlowerQuality` (`flower-quality.ts:153`), `advanceStoredCropQuality` (`crop-quality.ts:1264`), `flowerCutCycleForYear` (`phenology.ts:381`). |
| Engine mutation | Per cut: `gddAccrued` reset to 0, `dailyQuality`/`cumulativeQuality` reset to 1, `qualityHistory` cleared, `flowerCutting.cutsThisYear` incremented (`crop-completion.ts:1641`, `crop-zones.ts:1469-1472`). Per Night: vase life, turgor, damage, grade, quantity, value (`crop-quality.ts:1350-1362`). |
| Scheduler / Night caller | `advanceCropStandTick` per phase (`phenology.ts:700`); Night storage pass (`agronomy.ts:2196`); day-365 cut normalisation (`crop-completion.ts:1880-1895`). |
| Persisted state | Cut counter and plan, stand GDD/quality history, lot flower-quality snapshot, `storageLossPct`, `lastFlowerDecayOrdinal`. |
| Observation / alert | `gddToNextCut`, `cutsThisYear` (`observe-views.ts:3395-3412`); expiry notices with remaining vase life (`flower-enterprise.ts:1000-1018`). |
| Recovery action | Later-window cut, `hold_flowers` re-cool, sell before expiry, disposal. |
| Buyer / disposal gate | Persisted grade at every outlet (`flower-quality.ts:235-250`); cull channel or paid disposal. |
| Ledger / NAV settlement | Per-cut lot value and labour; Night value shrink; disposal loss. |
| Exact source symbol | `flower-quality.ts#advanceFlowerQuality`; `crop-quality.ts#advanceStoredCropQuality`; `phenology.ts#flowerCutCycleForYear`; `crop-zones.ts#assertFlowerCutRolloverReplay`. |
| Evidence class | source-verified. |

## Progressive degradation (pass)

- **Cold-chain decay is monotone and clamped.** `decayPerDay = (1 + temperaturePenalty + humidityPenalty) × spoilage`, with temperature penalty clamped 0–3, humidity penalty 0–2, spoilage 1–2 (`flower-quality.ts:170-176`). At the cooler setpoints (3.5 °C/92.5 %) the decay is 1.0 vase-day per day; unheld or failed-cooler holding uses 24 °C/55 % (`NO_COOLER_TEMPERATURE_C`/`NO_COOLER_RH_PCT`, `flower-quality.ts:145-146`) for a 4.75/day decay. Grade can only move down the ladder (`index = Math.max(index, …)`) and is forced to `cull` at zero vase life or 75 % damage (`flower-quality.ts:187-205`).
- **Storage shrink is bounded.** Per Night the grade-drop loss is `clamp(gradeDrop × 0.01, 0, 0.05)`, the applied loss is `max(target, previous)` (never reversed), and bunch quantity is rounded (`crop-quality.ts:1339-1362`). Cumulative loss cannot exceed 5 % per lot from grade drops.
- **Per-cut accumulation is bounded and explicit.** 650 °C·d per cut, four cuts, stand reset after each non-final cut, and a persisted counter the state invariants bound to `0..expectedCutsPerYear` (`src/farmbench/engine/state/invariants.ts:1146-1177`). A window's cut cannot settle after the window closes or after the cycle is exhausted (`crop-completion.ts:1402-1412`, `crop-zones.ts:1286-1294`).
- **Year-boundary normalisation is explicit, not arbitrary.** `flowerCutCycleForYear` resets only `cutsThisYear`/cycle start when the year advances, keeps `expectedCutsPerYear`, `maturityStage` and `windows`, and is pinned by `assertFlowerCutRolloverReplay` (`crop-zones.ts:1137-1180`). `lat.md/flowers.md` documents the renewal as intended.

## Bounded but incomplete

1. **No per-window ordinal binding.** `flowerCutWindowAllows` tests membership in the union of four windows (`flower-contract.ts:113-122`); nothing forces cut *n* into window *n*, so cuts can bunch into fewer windows while the counter remains the only limit. No economic gain is proven without a runtime probe, but the "four planned cuts, one per window" contract is not enforced.
2. **Cutting at the earliest flowering fraction pays full per-cut potential.** Readiness opens at 0.5 × 650 GDD (`phenology.ts:650-675`), and harvested yield is `yieldPotentialPerAcre × cumulativeQuality` (`crop-completion.ts:1562-1565`), independent of GDD at cut. Later GDD within the same cycle buys no yield, only the risk of a delay penalty after 0.95 target.
3. **Missed cut is not recovered later.** A skipped window does not increment the counter and no extra window appears, so at most the remaining windows can be cut; the unharvested value is never booked as a lot. The only "free later cut" route is the day-365 counter renewal for a surviving stand (finding F13).
4. **Cull lots do not keep degrading in value.** Once a lot is `cull`, the grade index cannot fall further, so `targetLoss` is 0 and `keep` stays 1: quantity and `valueCents` persist until sale or disposal (`crop-quality.ts:1339-1362`). Combined with the unprorated value left by settlement (F5), a cull lot can hold an unbounded inflated value at year end.
5. **The annual counter reset can inflate the final NAV.** At the day-365 Night, `advanceFieldCrop` normalises a surviving stand to `cutsThisYear: 0` (`crop-completion.ts:1880-1895`), and `growingCropValueCents` multiplies the current cut value by `expectedCutsPerYear - cutsThisYear` (`crop-valuation.ts:61-66`), so the final scored tick values a full new season on a one-year stand. Frost (provisional 2 °C hardiness, `weather.ts#FROST_CROP_HARDINESS_C:76`) usually kills the stand first; in a mild `realism_v1` climate it may not.

## Verdict

**Partially functional.** Vase-life decay, grade cascade, storage shrink and the cut counter are progressive, clamped and monotone. The cut-window ordinal, the cull-value progression and the day-365 NAV reset are not bounded correctly.
