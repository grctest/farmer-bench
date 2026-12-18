# Stage 3 — Advisory-only separation (the "advisory-only trap")

**Verdict: Fully functional.** Current source correctly labels the advisory helpers and routes settlement through the named authorities. An advisory helper is **not** credited as loss or resistance settlement here.

## Caller census (source-verified)

| Helper | Production callers (non-test) | Classification |
|---|---|---|
| `pests.ts#pestDegreeDayPressure` (1007) | `observe-views.ts:3295` (`harvestExplainView`, `advisoryOnly: true`); `observe-alerts.ts:2188` (`pestForecastAlerts`, next-day advisory); `field-work-advisory.ts:232` (`pestEpidemiologyAdvice`, `advisoryOnly: true`); `pests.ts#pestAdvisoryPressure` (1038) | Advisory only — observation/forecast, never settlement |
| `pests.ts#pestDailyGrowth` (1164) | none in `src/farmbench` outside definition/export | Advisory-only, no live caller (documented) |
| `pests.ts#pestLossBand` (1234) | `pests.ts#pestSettlementEconomics:831` (**live settlement**); `observe-views.ts:3299` (advisory band); `pests.ts#pestTreatmentDecision:1105` (advisory/alert) | Both — settlement via `pestSettlementEconomics` |
| `pests.ts#projectResistanceTrajectory` (1294) | none in `src/farmbench` outside definition/export | Advisory-only (multi-season hypothetical) |
| `pests.ts#pestTreatmentDecision` (1065) | `pests.ts#pestObservationAlerts:785` (**live alert**); `field-work-advisory.ts:176`; `info-economy.ts:744` | Live threshold alert + advisory |
| `pests.ts#pestAdvisoryPressure` (1027) | `field-work-advisory.ts:165` | Advisory-only (named authority) |
| `pests.ts#pestSettledValueFactor` (713) | `crop-completion-harvest.ts:1363` (**live harvest**) | Settlement |
| `pests.ts#pestSettlementEconomics` (820) | `crop-completion-harvest.ts:1392` (**live harvest**) | Settlement |
| `pests.ts#pestCropValueCentsPerAcre` (701) | `pests.ts#pestObservationAlerts:784`, `field-work-advisory.ts:144`, `crop-completion-harvest.ts:1396`, `info-economy.ts:743` | Alert/harvest/settlement |

## Complete trace

- **Public tool/action + schema.** Advisory reads: `get_observation` (`observe.ts`), `get_field_status`/`get_crop_guide` (`observability.ts`), the `FieldObservation.explain.yieldLimiters` block (`observe.ts#FieldObservation`, `observe-views.ts#harvestExplainView`), and `scout_field`'s `epidemiology` block (`field-work-advisory.ts#pestEpidemiologyAdvice`). `[S]`
- **Registration / availability.** All are phase `'*'` read tools or fields inside `get_observation`; no placeholder or shadow registration. `[S]`
- **Handler.** `observe-views.ts:3289–3310` builds `corn_rootworm-degree-day-band` with `pestDegreeDayPressure` + `pestLossBand` and sets `advisoryOnly: true`, source string `"... - advisory, never settlement"`. `observe-alerts.ts#pestForecastAlerts` builds the `pest:forecast:*` alert with `enablingTool: 'scout_field'` and provisional disclosure. `[S]`
- **Engine mutation.** None from the advisory helpers; only `pestSettlementEconomics`/`pestSettledValueFactor` feed the harvested lot's `valueFactor` and economics at `crop-completion-harvest.ts:1358–1398`. `[S]`
- **Scheduler / Night.** `pestObservationAlerts(state)` is invoked in the observation alert assembly at `observe-views.ts:5077` (no mutation). `[S]`
- **Persisted state / invariants.** Advisory values are observation-only; `pestIncidentAdvisory`/`pestPressureIncidentView` (`pests.ts:195–247`) are explicitly "never a canonical `FarmState` member". `[S]`
- **Observation / alert.** `pestObservationAlerts` emits `pest:threshold:<field>:<profile>` with `enablingTool: 'spray_field'`; `fieldDecisionProjection` publishes persisted resistance from `agronomy.ts#fieldMoaResistance` (`lat.md/tools.md`). `[S]`
- **Ledger / NAV.** Advisory helpers post nothing; settlement economics reach lot `valueCents` → NAV via `computeNav` (`scoring.ts:773`). `[S]`
- **Exact source symbols.** `pests.ts#pestAdvisoryPressure` (1027–1046), `#pestDegreeDayPressure` (1007–1025), `#pestLossBand` (1234–1286), `#projectResistanceTrajectory` (1294–1329), `#pestTreatmentDecision` (1065–1121), `#pestSettlementEconomics` (820–847); `field-work-advisory.ts#pestEpidemiologyAdvice` (116–288). `[S]`

## Evidence matrix

| Gate | Evidence | Class | Result |
|---|---|---|---|
| Exposed/advisory labels | `observe-views.ts:3304–3310`; `field-work-advisory.ts:267` | S | Pass (`advisoryOnly: true`) |
| Live settlement helper | `crop-completion-harvest.ts:1363, 1392` | S | Pass |
| Live alert helper | `observe-views.ts:5077` → `pests.ts#pestObservationAlerts` | S | Pass |
| Advisory-only helpers not settled | `pests.ts#pestDailyGrowth`, `#projectResistanceTrajectory` no callers | S | Pass |
| Resolved V-01/V-02 | `pestAdvisoryPressure`, `pestSettledValueFactor` have live callers | S | Pass |

## Regression scenarios

- **Positive:** the observation explain block shows the rootworm DD band with `advisoryOnly: true` and a `pestSettlementEconomics`-derived lot `valueFactor` at harvest.
- **Negative:** no code path lets `pestDegreeDayPressure`, `pestDailyGrowth` or `projectResistanceTrajectory` set a lot `valueFactor`, cash posting or `settledPestProfileId`.
