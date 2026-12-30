# Stage 3 — The advisory-only trap

## Scope

Verify which of `pestDegreeDayPressure`, `pestDailyGrowth`, `pestLossBand`, `projectResistanceTrajectory` and `pestTreatmentDecision` have production callers, and whether the 0.3 maximum loss reaches grain grade and `mycotoxinRiskIndex` for `fusarium_head_blight`.

## Verdict: Partially functional (source-verified)

## Evidence matrix — caller separation

| Helper | Real production callers (`src/`) | Classification | Evidence class |
|---|---|---|---|
| `pests.ts#pestDailyGrowth` | **none** (tests only) | advisory-only, no live caller | source-verified |
| `pests.ts#projectResistanceTrajectory` | `tools/registry/observability.ts:3031` (read-only status projection) | advisory-only readout | source-verified |
| `pests.ts#pestLossBand` | `pests.ts#pestSettlementEconomics` (852), `pests.ts#pestTreatmentDecision` (1097), `observe-views.ts#harvestExplainView` (4615) | settlement + advisory | source-verified |
| `pests.ts#pestDegreeDayPressure` | `field-work-advisory.ts#pestEpidemiologyAdvice` (240), `observe-views.ts:4611`, `observe-alerts.ts#pestForecastAlerts` (2499), `pestAdvisoryPressure` (1070) | advisory / observation / alert | source-verified |
| `pests.ts#pestTreatmentDecision` | `field-work-advisory.ts#pestEpidemiologyAdvice` (184), `pests.ts#pestObservationAlerts` (808), `info-economy.ts:825`, `observe-alerts.ts:4620` | advisory / threshold alert | source-verified |
| `pests.ts#economicThresholdPressure` | `wildlife.ts#wildlifeFieldFactor` area (419), `pestTreatmentDecision` (1122) | live threshold + vertebrate floor | source-verified |
| `pests.ts#pestSettlementEconomics` | `crop-completion-harvest.ts:1477` (stored as `lot.pestEconomics`), `pestSettledValueFactor` | settlement report | source-verified |

## Live-vs-advisory conclusions

- `pestDailyGrowth` is **not** a live pressure/loss path. Its only callers are tests. This is a documented advisory gap, not a defect (see `lat.md/precision-agronomy.md`).
- `projectResistanceTrajectory` is a hypothetical multi-season projection exposed on the observability read, **not** settled state. Live cross-season resistance is `agronomy.ts#fieldMoaResistance` → `application-constraints.ts#resistanceFactorAfterSpray`.
- `pestLossBand` is **not** advisory-only: `pestSettlementEconomics` consumes it and stores it as `pestEconomics` on the harvested lot. However, for disease profiles the lot's `pestValueFactor` is deliberately skipped (`crop-completion-harvest.ts:1448` checks `settlementProfile.kind === 'disease'`), so `lot.pestEconomics.valueFactor` is metadata and the applied wheat/barley loss comes from `fusariumTimingAdjustment` (see stage 6 / finding F-03).
- `pestDegreeDayPressure` is an advisory/observation/alert path (harvest explain and forecast alerts), not settlement.
- `pestTreatmentDecision` is the live economic decision used by both scouting advice and the threshold alert (`pestObservationAlerts`); its result gates the spray via `sprayThresholdBlock`.

## Does the 0.3 max loss reach grain grade and `mycotoxinRiskIndex`?

| Requirement | Source path | Evidence class | Result |
|---|---|---|---|
| Reaches grain grade | `crop-quality.ts#fusariumTimingAdjustment` (2190) → `crop-completion-harvest.ts:1224–1225` → `diseaseGrade` → `worstGrade` (1533) | source-verified | **yes** — pressure ≥ 0.5 → `sample`; 0.25–0.5 → `US No. 3`; unsprayed grade is a persisted lot grade |
| Reaches persisted yield / value | `diseaseFactor` applied in `settledValueFactor` (1440–1453) | source-verified | **yes** — the value factor is applied to `valueCentsPerUnit` |
| Reaches `mycotoxinRiskIndex` on barley | `donRiskPct` (1227) → lot → `drying.ts#mycotoxinRiskIndex` (1422) → `crop-quality.ts#donAdjustedMycotoxinRisk` | source-verified | **yes** for barley (whole field and zoned) |
| Reaches `mycotoxinRiskIndex` on winter wheat | whole-field path never sets `donRiskPct` | source-verified | **no** — see stage 6 / finding F-01 |
| 0.3 max-loss number itself | `fusariumTimingAdjustment` uses a hard-coded 0.55–0.7 band, not `profile.maxYieldLossPct` | source-verified | **no** — see finding F-03 |

## Operational trace

- **Public surface:** `scout_field` exposes `pestDegreeDayPressure`-derived forecast; alert `pest:forecast:<field>:<profile>`; `get_field_status` publishes advisory `pestPressure`.
- **Ledger:** `pestSettlementEconomics` is attached to the lot as `pestEconomics` at harvest; it posts no cash by itself. The treatment cost posts at Night via `agronomy.ts#settleSprayCharges` (see stage 5).
- **Exact symbols:** `src/farmbench/engine/pests.ts#pestDailyGrowth`, `#projectResistanceTrajectory`, `#pestLossBand`, `#pestSettlementEconomics`, `#pestDegreeDayPressure`, `#pestTreatmentDecision`.
- **Evidence class:** `source-verified`.
