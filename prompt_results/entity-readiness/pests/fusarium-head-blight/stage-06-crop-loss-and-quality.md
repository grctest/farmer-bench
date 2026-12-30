# Stage 6 — Crop loss and quality

## Scope

Verify the pressure that survives treatment reaches the persisted lot quality or harvested yield for winter_wheat and barley, that a severe `fusarium_head_blight` outbreak visibly lowers grade or bushels, and that the loss is settled at every sale outlet rather than only in a report.

## Verdict: Partially functional (source-verified)

## Evidence matrix

| Check | Source symbol | Evidence class | Result |
|---|---|---|---|
| Harvest reads persisted pressure | `crop-completion-harvest.ts:1203–1231` | source-verified | pass — combines `stand.infectionPressure` with persisted `leafWetnessHours / 15` |
| Grade and value from head blight | `crop-quality.ts#fusariumTimingAdjustment` (2190) | source-verified | pass — unsprayed: ≥0.5 → valueFactor 0.55–0.7 + `sample`; 0.25–0.5 → 0.88 + `US No. 3`; sprayed at head → 1–1.05 + `US No. 1/2` |
| Grade reaches the lot | `crop-completion-harvest.ts:1224–1225` → `diseaseGrade` → `worstGrade` (1533) → `lot.grade` | source-verified | pass — `sample`/`US No. 3` is persisted |
| Value reaches the lot | `diseaseFactor` in `settledValueFactor` (1440–1453) → `valueCentsPerUnit` | source-verified | pass |
| Yield/bushel loss | `diseaseFactor` is applied to price, not bushels; `fieldPestQuality` quality divisor reduces `cumulativeQuality` → yield at harvest | source-verified | pass (indirect) — severe pressure reduces real yield through `cumulativeQuality` and directly cuts `valueCentsPerUnit` |
| Barley DON → `mycotoxinRiskIndex` | `donRiskPct = round(diseasePressure*100)` at 1227; `drying.ts#mycotoxinRiskIndex` (1422) | source-verified | pass — `mycotoxinRiskIndex = max(base, donRiskPct)`; `cropQualityRefusal` rejects ≥50 to `sample` at every outlet |
| Zoned harvest DON | `crop-zone-commit.ts:615–620` | source-verified | pass — sets `donRiskPct` for both wheat and barley |
| **Winter wheat whole-field DON** | `crop-completion-harvest.ts:1226–1234` | source-verified | **finding F-01** — `donRiskPct` is only assigned inside `if (crop.id === 'barley')`; winter wheat has no DON / mycotoxin signal |
| **Settlement band uses profile maxLoss** | `crop-quality.ts#fusariumTimingAdjustment` (2208–2222) | source-verified | **finding F-03** — hard-coded 0.55–0.7 band, not `profile.maxYieldLossPct(0.3)`; at pressure 1.0 the applied loss is 40% (0.6) while `pestLossBand` reports 30% |
| Sale-outlet enforcement (barley) | `drying.ts#effectiveGradeForLot` (1476) + `crop-quality.ts#cropQualityRefusal` (2493) | source-verified | pass — a `sample` grade or DON ≥ 50 is enforced at spot/elevator/direct/Night paths |
| Sale-outlet enforcement (wheat) | `effectiveGradeForLot` | source-verified | pass for grade `sample` (grade floor is persisted); no DON refusal because `donRiskPct` is absent (F-01) |
| `pestEconomics` metadata | `crop-completion-harvest.ts:1477` | source-verified | present — stored on lot; its `valueFactor` is not applied when the profile is a disease (double-count guard) |

## Operational trace

- **Public tool/action + schema:** `harvest_field` (`field_work`, phase `M/A/E`); the outcome is the persisted lot in `state.inventory`.
- **Handler:** `crop-completion-harvest.ts#applyHarvestCompletion` (whole field) and `crop-zone-commit.ts` (zoned).
- **Engine mutation:** creates a lot (`harvestToInventory`) with `grade`, `valueCentsPerUnit`, `donRiskPct` (barley) and `harvestReport`; removes the stand.
- **Scheduler / Night caller:** `runTick` → harvest work-order completion; lot then enters Night storage/NAV.
- **Persisted state / invariants:** `state.inventory[].grade`, `.valueCentsPerUnit`, `.donRiskPct`, `.harvestReport`; `assertStateInvariants`.
- **Observation / alert:** `harvestExplainView` (partial — F-04); after harvest, `get_storage_status` / sale quote read the lot.
- **Ledger / NAV / scoring:** spot sale uses `spotQuoteForLot` → `effectiveGradeForLot`; NAV marks the lot at its grade-discounted value.
- **Exact source symbol:** `crop-quality.ts#fusariumTimingAdjustment`, `crop-completion-harvest.ts:1203–1231`, `drying.ts#mycotoxinRiskIndex`, `crop-quality.ts#cropQualityRefusal`.
- **Evidence class:** `source-verified`.

## Severity of an outbreak

With `infectionPressure = 0.6` (wetter than threshold, flowering canopy) and no head spray: `diseasePressure ≈ 0.6 × (leafWetness/15)`; if `leafWetnessHours ≥ 15`, `diseasePressure = 0.6 ≥ 0.5` → `fusariumTimingAdjustment` returns valueFactor `0.64` and grade `sample`, then `worstGrade` forces the lot to `sample`. This is a visible, persisted grade collapse. If sprayed at flowering within ±7 days of predicted flowering, the same pressure yields `US No. 2` and valueFactor `1.02` (capped 1.05), so the governance path is present.

The caveat is that `fusariumTimingAdjustment` does not use the profile's `maxYieldLossPct = 0.3`, so the "0.3 max loss" quoted in the profile is not the number that settles.
