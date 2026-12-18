# Stage 4 — Live settlement path (`waterhemp`)

**Verdict: partially functional.** Gates: **E** pass, **R** pass, **X** pass, **F** pass (yield/cumulative quality really moves), **O** pass, **S** **partial** (finding **WH-01**), **P** n/a.
Evidence class: **source-verified**; no runtime probe.

## Evidence matrix

| # | Material claim | Evidence class | Exact source symbol |
|---|---|---|---|
| 4.1 | `advancePestPressure` is called by agronomy and mutates pressure in 0..1 with basis-point caps | source-verified | `pests.ts#advancePestPressure` (87–116); `agronomy.ts:940` |
| 4.2 | Live `fieldPestQuality` consumes the selected profile, stage, seedbank, resistance, drift/beneficial/wildlife factors and writes a real quality multiplier into the stand's daily quality product | source-verified | `agronomy.ts#fieldPestQuality` (1021–1108), call at 1691–1755, `pestQuality: pestQ` at 2033 |
| 4.3 | `settledPestProfileId` is persisted on `field.cropQuality` at Night for the profile chosen from live pressure | source-verified | `agronomy.ts#settledField` (2066–2080) |
| 4.4 | `diseaseInfectionPressure` via `crop-zones.ts#cropWeatherStress` is live but is **disease-only**; for corn/soybean it selects gray-leaf-spot/white-mould, never waterhemp | source-verified | `crop-zones.ts` (1915–1946); `pests.ts#diseaseInfectionPressure` (977–980) |
| 4.5 | `sclerotiniaDiseasePressure`/`sclerotiniaHarvestSettlement` applies only to dry_bean/sunflower; returns all-neutral for corn/corn_early/soybean | source-verified | `crop-completion-harvest.ts#sclerotiniaHarvestSettlement` (305–312, 328–331) |
| 4.6 | Harvest's `pestSettledValueFactor` and `pestSettlementEconomics` are fed `diseasePressure` — a disease/blight scalar — never the persisted weed pressure component | source-verified | `crop-completion-harvest.ts:1197`, `1348–1366`, `1389–1398` → **WH-01** |
| 4.7 | `stand.infectionPressure` stamped at Night is a disease value only; no weed-pressure field is stamped | source-verified | `agronomy.ts:1980–1982` |
| 4.8 | `advanceWeedSeedbank` runs on the field pass and persists `field.weedSeedbank`; `decayHerbicideCarryover` persists carryover | source-verified | `agronomy.ts:1481–1497`, `1571–1572` |

## Complete trace

- **Public tool/action and schema**: no direct pressure tool; entry points are `scout_field`, `spray_field`, `start_work_order (operation:'weed')`, all provider-visible and non-placeholder. [source-verified]
- **Registration and availability predicate**: `scout_field` phase `'*'` (`field-work.ts:699`); `spray_field` M/A/E (`field-work.ts:370`); `start_work_order` M/A/E (`registry/scheduler.ts:342`). None has a domain prerequisite that hides it from an opening corn/soy farm. [source-verified]
- **Handler**: `agronomy.ts#createAgronomySystem` field loop at 1450–1755; `fieldPestQuality` at 1694; `settledProfile` at 1663–1678. [source-verified]
- **Engine mutation**: `pestQ` → `advanceFieldCrop({pestQuality})` (1996–2033) → `stand.cumulativeQuality`; harvest uses `biologicalYield = yieldPotential × cumulativeQuality` (documented at `lat.md/crops.md:58`, implemented in `crop-completion-harvest.ts` via `harvestToInventory` at 1407+). [source-verified]
- **Scheduler/Night caller**: `tick.ts#runTick` canonical order `scheduler → agronomy → … → scoring → observation`; Night phase posts the weed charge (`agronomy.ts:2213–2236`). [source-verified]
- **Persisted state and invariants**: `field.weedSeedbank`, `field.herbicideCarryover` bounded 0..1 by `state/invariants.ts#assertFieldChemicalState` (701–718), invoked from `assertStateInvariants` (189). [source-verified]
- **Observation/alert**: `pests.ts#pestObservationAlerts` and `observe-alerts.ts#weedManagementAlerts` disclose the threshold/seedbank/resistance with enabling tools (stage 9). [source-verified]
- **Ledger/NAV settlement**: weed treatment charges post through `agronomy.ts#weedCompletionCharges` → `agronomy-charges.ts#settleAgronomyCharges` (see stage 5). Harvest lot value is where **WH-01** bites: the published waterhemp economics are not applied to the lot's value factor. [source-verified]

## Finding detail — WH-01 (High)

- `crop-completion-harvest.ts:1358–1366` sets `pestValueFactor` from `pestSettledValueFactor({profile: settlementProfile, pressure: diseasePressure})`.
- `crop-completion-harvest.ts:1389–1398` sets `pestEconomics` from the same `diseasePressure`.
- `diseasePressure` is sourced from `stand.infectionPressure` for corn/corn_early/soybean (1197), from `blightPressure` for potato (1177), or from `sclerotiniaHarvestSettlement` for dry_bean/sunflower (1215+). It is **never** the weed component.
- Consequence for waterhemp: with no disease infection pressure, `diseasePressure = 0`, so `pestValueFactor = 1` and `pestEconomics = undefined` — the profile's 1,800¢/acre, 0.85 efficacy and 30% max loss are never booked at harvest. When `infectionPressure > 0`, the persisted waterhemp id can instead cause waterhemp's numbers to be applied to a *disease* pressure scalar. Both outcomes are wrong for the weed.
- The real yield impact still occurs earlier via the per-tick `pestQuality` accumulator, so the pest is consequential; this is a mis-settlement/advertised-capability defect, not a total absence of loss.
- Exact fix and regression scenarios: `findings-and-fixes.md#WH-01`.
