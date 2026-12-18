# potato — stage summary (source-verified re-run)

Persona: seed `3`, ruleset `realism_v1`, canonical opening, 365-day horizon.
No dispatcher probe and no tests were run. Per-stage full traces are in the
`stage-NN-*.md` documents; this page is the index/summary.

Gates: **E**xposed · **R**eachable · **X**ecuted · **F**fective ·
**O**bservable/recoverable · **S**ettled/durable · **P**repeatable/economical.

| # | Stage | Gates | Verdict | Open findings |
|---|---|---|---|---|
| 1 | Identity/catalog/discovery | E/R/X ✓, F partial, O/S ✓, P n/a | partially functional | POT-L1, POT-L2 |
| 2 | Site and soil | all ✓ | fully functional | — |
| 3 | Nutrition | all ✓ | fully functional | — |
| 4 | Weather/climate | E/R/X/F/O ✓, S ✓, P partial | partially functional | POT-M4 |
| 5 | Management practices | E/R/X/F/O ✓, S ✓, P partial | partially functional | POT-M2 |
| 6 | Planting calendar | all ✓ | fully functional | — |
| 7 | Growth/monitoring | all ✓ | fully functional | — |
| 8 | Harvest timing | all ✓ | fully functional | — |
| 9 | Harvest/execution/grading | all ✓ | fully functional | — |
| 10 | Sale economics | E/R/X/F ✓, O partial, S ✓ | partially functional | POT-H1, POT-C1 |
| 11 | Storage | E/R/X/F/O ✓, S ✓, P partial | partially functional | POT-M1 |
| 12 | Unsellable output | E/R ✓, X **fail**, F/O **fail**, S ✓ | **not functional** | POT-C1, POT-H1 |
| 13 | Profit/repeatability | E/R/X/F/O/S ✓, P unverified | not verifiable | no economics lane |

## Resolved since the prior audit (current source)

| Prior lead | Current evidence | Status |
|---|---|---|
| "Cure band not keyed in generic storage path" (PT-03) | `crop-quality.ts#rootCellarConditionMultiplier` (4–10 °C / 90–95 % RH) + `potatoCellarRotSharePct` + `tools/registry/storage.ts#store_root_crop` publishes `storageTemperatureC`/`storageHumidityPct` from `grain-handling.json` | resolved |
| "Planter scoping not enforced" (PT-04) | `machine-capability.ts#machineCapabilityVerdict` has an explicit `CROP_SCOPE_MISMATCH` plant branch | resolved at the gate level; residual gap POT-M2 |
| "Blight/cure/stored-quality do not reach lots" | `harvestQualityOverlay` potato branch, `advanceStoredCropQuality` root branch and `crop-completion-harvest.ts` stamp grade + `storageQuality` | resolved |
| "Caller-controlled sale price" | `settledLotPriceCents` single choke point; caller price keys echoed in `ignoredArgs` at every outlet | resolved |
| "advisory-only legacy water-stress helper" | `waterStressKyDiagnostics` is live in `observe-alerts.ts`, `observe-views.ts`, `registry/observability.ts` | resolved |
| `MULCH_BONUS_CROPS` / grain-handling profile fallback | both live at harvest | resolved |
| "mandatory plow is silently optional" | `registry-work-order-planting.ts` returns `PLOW_REQUIRED` before booking; `scheduler/carry-over.ts#plowObligationResumeDecision` holds paused followers | resolved |

Still open from the prior pack: PT-01/POT-L1 (doc drift), PT-02/POT-M1 (no cure
clock), PT-05 (no potato economics lane, folded into stage 13 as "not verifiable").
