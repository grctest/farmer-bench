# Stage 3 - Thresholds

**Verdict: Effective in source. Degree-day, leaf-wetness, disease-infection and economic-threshold math are state-derived and feed both advice and settlement.**

`pestDegreeDayShare` normalizes accrued degree-days against the profile's threshold; `diseaseInfectionPressure` combines thermal share, canopy wetness above the wetness threshold, stage susceptibility and inoculum; `pestDegreeDayPressure` wraps both for advisory use; `pestTreatmentDecision` compares preventable loss with treatment cost to publish an economic threshold and a treat/wait verdict; `pestSettlementEconomics` books the same band at harvest.

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Exposed | `scout_field` advisory (`epidemiology`) | `pestEpidemiologyAdvice` (`field-work-advisory.ts:113-290`) | source-verified |
| Exposed | `get_disease_risk` readout | `quotes.ts` entry → persisted leaf wetness and infection pressure per field | source-verified |
| Executed | degree-day from weather | `pestDegreeDaysForDay` (`field-work-advisory.ts:139-144`) | source-verified |
| Effective | pressure prefers persisted infection | `input.stand.infectionPressure ?? pestAdvisoryPressure(...)` (`field-work-advisory.ts:152-166`), `pressureSource` reported (`:268-271`) | source-verified |
| Effective | stage susceptibility | `susceptibleStages` (`field-work-advisory.ts:167-170`) | source-verified |
| Effective | economic threshold | `economicThresholdPressure` (`pests.ts:963-1050`) | source-verified |
| Effective | crop value from catalog | `pestCropValueCentsPerAcre` (`pests.ts:600-612`) | source-verified |
| Effective | recent control suppression | `sprayControlRecently` (`crop-zones.ts:1978-...`), `recentFungicide → 0.3` multiplier (`crop-zones.ts:1942-1957`) | source-verified |
| Effective | beneficial suppression | `fieldPestSuppression` / `beneficialFieldFactor` (`beneficials.ts:288-302`, `:360-383`) | source-verified |
| Effective | harvest settlement uses the same band | `pestSettlementEconomics` (`pests.ts:700-740`) at `crop-completion-harvest.ts:1284` | source-verified |
| Observable | forecast with confidence and unavailable reason | `forecast` block and `forecastUnavailableReason` (`field-work-advisory.ts:203-267`) | source-verified |
| Settled | pest loss reaches grade/value | `fieldPestQuality` → harvest `quality` → `pestSettledValueFactor` | source-verified |
| Repeatable | pure functions, no state written | advisory only (`advisoryOnly: true`) | source-verified |
| Runtime | threshold crossings in a season | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| Economic threshold = loss covers cost | `economicThresholdPressure` (`pests.ts`) reused by `pestTreatmentDecision` (`:1010-1020`) | source-verified |
| Under-dose treatment counts as less effective | `efficacy` clamp in `pestTreatmentDecision` (`:990-1000`) | source-verified |
| Disease pressure bootstraps from weather even at zero persisted value | `cropWeatherStress` comment and `candidateProfile` (`crop-zones.ts:1921-1944`) | source-verified |
| Scout pressure ignores the weather input used at settlement | `scout_field` call without options (`field-work.ts:745-751`) vs `agronomy.ts:1625-1637` | source-verified |
| Advisory-only marker is explicit | `advisoryOnly: true` (`field-work-advisory.ts:259`) | source-verified |

## Gaps

- **IPM-05 (Low):** the pressure written to scouting history by `scout_field` comes from `pestPressureComponents` without the weather input that harvest settlement passes (`field-work.ts:745-751` vs `agronomy.ts:1625-1637`), so the recorded threshold pressure can differ from the pressure that eventually settles the loss. The advisory `epidemiology` block does use live weather, so the record and the tool output can also disagree.
- All pest models are provisional (estimate/low) per the provisional register; that is disclosed, not a defect.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.
