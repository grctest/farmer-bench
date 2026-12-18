# Stage 9 — Observation and alerts

**Verdict: Partially functional.** Scouting publishes bounded per-guild pressure, the threshold alert names `corn_rootworm` and an enabling spray tool, and the advisory band is honest. But the three advisory surfaces disagree on which pest is relevant on corn, and the live threshold alert's crop value is the flat fallback constant rather than the state-derived catalog value.

## Complete trace

- **Public tool/action + schema.** `scout_field` (`field-work.ts:699`), `get_field_status` (`observability.ts:498`), `get_observation`/`FieldObservation` (`observe.ts#buildObservation`), advisory explain block (`observe-views.ts#harvestExplainView`), pest threshold/forecast alerts assembled at `observe-views.ts:5077–5078`. `[S]`
- **Registration / availability.** All read/observe tools phase `'*'`; `scout_field` phase `'*'`; no hidden prerequisites. `[S]`
- **Handler.** `scout_field` → `pestPressureComponents` + `pestProfileForCrop` + `fieldPestQuality` + `pestEpidemiologyAdvice` (`field-work.ts:748–838`); alert assembly → `pestObservationAlerts(state)` (`observe-views.ts:5077`) and `pestForecastAlerts(state, seed)` (5078). `[S]`
- **Engine mutation.** `scout_field` persists a bounded scouting record via `scouting.ts#createScoutingRecord`/`#appendScoutingRecord` (12-visit cap); alerts are observation-only. `[S]`
- **Scheduler / Night.** No Night caller beyond observation assembly; alerts recompute from persisted state each observation. `[S]`
- **Persisted state / invariants.** `field.scoutingHistory[]` with `{day, yearIndex, pressure, focus, treatment}`; `SCOUTING_HISTORY_LIMIT = 12`. `[S]`
- **Observation / alert content.** `pestObservationAlerts` (`pests.ts:735–800`) picks profile via `profileForCropState` with **equal** weed/insect/disease components → `corn_rootworm` (first corn profile) and emits `pest:threshold:<field>:<profile>` with severity `medium`/`high`, message `...exceeds the economic threshold; scout_field then spray_field`, `enablingTool: 'spray_field'`. `[S]`
- **Ledger / NAV.** None (observation only). `[S]`
- **Exact source symbols.** `pests.ts#pestObservationAlerts`, `#pestScoutingAccumulatedPressure:249–275`, `#pestCropValueCentsPerAcre:701–711`, `#PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE:693`; `scouting.ts#scoutingTruth`, `#scoutingObservation`; `observe-alerts.ts#pestForecastAlerts:2174–2214`, `#pestProfileDisclosure`; `observe-views.ts:3289–3310, 5077–5078`. `[S]`

## Disclosed state

- Current pressure: `scouting.ts#scoutingTruth` publishes `weeds/insects/disease` from the same `pestPressureComponents` used by the live path; `pestScoutingAccumulatedPressure` publishes the 7-day peak used by the alert. `[S]`
- Economic threshold: `pestTreatmentDecision.economicThreshold` in `pestEpidemiologyAdvice` (state-derived catalog crop value when a catalog is passed) and in the threshold alert (flat fallback, see residual below). `[S]`
- Stage window: `pestEpidemiologyAdvice` sets `stageSusceptible` from `profile.susceptibleStages` (`field-work-advisory.ts:173–181`); `cropSprayWindowAlert` publishes windows for dry bean/barley/potato only (not corn). `[S]`
- Next enabling tool: `spray_field` (threshold alert), `scout_field` (forecast alert), `release_beneficials` (release view). `[S]`

## Profile inconsistency (Medium, CRW-04)

Three surfaces name different profiles on corn:
- `pestObservationAlerts` passes equal components → picks `corn_rootworm` (insertion order). `[S]`
- `scout_field`'s `pestProfileForCrop` passes `pestPressureComponents` → weeds dominate → `waterhemp`. `[S]`
- `pestForecastAlerts` loops all crop profiles and picks the highest `pestDegreeDayPressure`; waterhemp's 250 DD threshold gives the largest thermal share → `waterhemp` (or gray_leaf_spot on wet days). `[S]`

An agent reading the alert treats rootworm, then scouting and the forecast redirect it to a weed — material friction and a broken mental model of the entity. `[S]`

## Residual observation (not a reopened V-04)

`observe-views.ts:5077` calls `pestObservationAlerts(state)` with **no** catalog argument, so inside `pests.ts:780–784` `crop` is undefined, `pestCropValueCentsPerAcre(crop)` is undefined, and the alert uses `PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE = 100,000` rather than the field's catalog crop value. The helper itself is live and V-04 is recorded as resolved in current source (see findings-and-fixes.md); this call-site residual is recorded here as an observation, not a reopened finding. `[S]`

## Evidence matrix

| Gate | Evidence | Class | Result |
|---|---|---|---|
| Exposed `scout_field`/observe tools | `field-work.ts:699`; `observe.ts` | S | Pass |
| Executed — scouting persists | `scouting.ts#appendScoutingRecord` | S | Pass |
| Observable pressure/threshold/stage/next tool | `pests.ts#pestObservationAlerts`; `field-work-advisory.ts#pestEpidemiologyAdvice` | S | Pass |
| Alert enabling tool registered | `registry.ts#enablingToolCoverageReport`; `findTool('spray_field')` | S | Pass |
| Consistent profile across surfaces | alert vs scout vs forecast | S | **Fail (CRW-04)** |
| Crop value on live alert | `observe-views.ts:5077` no catalog | S | Residual observation |

## Regression scenarios

- **Positive:** alert, scout card and forecast all name `corn_rootworm` on a rootworm-pressured corn field with the same numeric threshold, and each names the correct next tool.
- **Negative (current):** alert names `corn_rootworm` while `scout_field`'s epidemiology card and the next-day forecast name `waterhemp` on the same field/day.
