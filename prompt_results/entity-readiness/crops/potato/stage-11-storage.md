# Stage 11 — Storage: ideal conditions, rot by condition, spoilage→price

Verdict: **partially functional** (E/R/X/F/O/S pass; P partial). Evidence:
source-verified + committed-artifact. Not runtime-probed.

## End-to-end trace

| Link | Current evidence |
|---|---|
| Public tool / schema | `store_root_crop` (`registry/storage.ts#store_root_crop`, hand-written rich description; optional `temperatureC`/`relativeHumidityPct`, `clampCondition`, `clampHoldDays`, `ventilationOn`), `manage_storage` (protect_clamp, bait, bin prep), `get_storage_status`, `potatoStorageHoldingWindow`, `build_root_storage`. |
| Registration / availability | `storage` domain, phase `M/A/E` for mutations; read tools phase `*`; `store_root_crop` validates catalog `root_crop` flag and `cwt`/`t`/`short_ton` unit. |
| Handler → engine mutation | `storage.ts#store_root_crop` stamps `storageStructureId`, `holdingTempC`, `holdingRhPct`, `clampCondition`, `clampHoldDays`, `ventilationOn`; `protectClampLot`; `crop-quality.ts#advanceStoredCropQuality` nightly. |
| Scheduler / Night caller | `agronomy.ts` lines 2194–2200 calls `advanceStoredCropQuality(state.inventory, clock, structures)` at `phase === 'night'`; `applyRootFrostExposure` follows; `market-system.ts#createMarketSystem` stamps co-stored risk. |
| Persisted state / invariants | lot `storageQuality{storability,curingDays,storageLossPct,cellarRotPct,holdingTempC,holdingRhPct,clampCondition,clampHoldDays,ventilationOn,storedYearIndex,storedDay}`; invariant caps `storability ∈ [0,1]`, `storageLossPct ∈ [0,1]`, integer `curingDays`. |
| Observation / alert | `get_storage_status` publishes `potatoHoldingWindow` and cellar readings; `rootHoldingWindowStatus` alerts overrun; `cropQualitySaleOverlay` (advisory) publishes holding window and cellar rot. |
| Ledger / NAV | nightly shrink reduces lot `valueCents`/`quantity` in place; `scoring.ts` inventory bucket reads the persisted lot value; `protect_clamp` posts its paid cost. |

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| Cellar/cure clock exists rather than only grain-bin logic | `storage.ts#store_root_crop` + `crop-quality.ts#advanceStoredCropQuality` produce/root branch | source-verified | storage decay clock exists; **cure** is a static stamped `curingDays` (POT-M1) |
| 4–10 °C / 90–95 % RH band keyed | `catalog/data/grain-handling.json` potato row; `crop-quality.ts#rootCellarConditionMultiplier` (warm/dry multipliers), `#potatoCellarRotSharePct` (wet RH >95) | committed-artifact + source-verified | live — prior PT-03 lead resolved |
| `potatoCureOutcome` + `advanceStoredCropQuality` drive storability 0.45–0.95 with 1–12 %/30 d | `crop-quality.ts#potatoCureOutcome`, `#advanceStoredCropQuality` (`idealMonthlyLoss = clamp((1-storability)*30, 0.01, 0.12)`, root multipliers, `regradedRootGrade`) | source-verified | live |
| Warm/wet holding accelerates rot; poor cure pushes US No.1→US No.2/sample | `rootCellarConditionMultiplier`, `potatoCellarRotSharePct`, `regradedRootGrade`, `rootBruiseFloor` | source-verified | live |
| `binMixingSpoilageShare` / `siloHeatingRisk` only where they genuinely apply | `storage-logistics.ts#binMixingSpoilageShare`, `#siloHeatingRisk` (grain/wet-holding paths); root lots use the produce/root branch | source-verified | correctly scoped |
| Spoilage flows into `settledLotPriceCents` | nightly shrink rewrites lot `valueCents`/`grade`; `lotQualityPricingInputs` + `settledLotPriceCents` read persisted lot value/grade at every outlet | source-verified | live |
| 7–14-day peak holding life | `catalog/data/grain-handling.json` `short_term_holding_hours 168–336`; `potatoHoldingProfile()`/`potatoStorageHoldingWindow` publish days | committed-artifact + source-verified | live as advisory window; overrun alerts exist |

## Findings

- **POT-M1 (Medium)** — no temporal cure gate: a harvested potato lot is
  immediately storeable/saleable with a stamped `curingDays` number, and no
  `cureStartedDay`/`cureCompleteDay` advances storability through the 10–14-day
  13–16 °C cure. `rootCellarConditionMultiplier` prices *holding* conditions but
  does not enforce a cure period before sale or grade confirmation.

No runtime storage tick was executed; nightly shrink is a source-level conclusion.
