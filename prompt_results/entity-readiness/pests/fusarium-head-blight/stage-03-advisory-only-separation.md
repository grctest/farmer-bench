# Stage 3 — Advisory-only separation

**Verdict: fully functional** (the live/advisory boundary is correctly drawn;
the residual advisory-only degree-day band is documented, not credited as
settlement). Evidence: **source-verified**.

## Evidence matrix

| Helper | Production caller(s) | Class | Correctly labelled? |
|---|---|---|---|
| `pestDegreeDayPressure` | `field-work-advisory.ts#pestEpidemiologyAdvice:232`, `observe-views.ts#harvestExplainView:3295`, `observe-alerts.ts:2188` | source-verified | yes — advisory/observation |
| `pestDailyGrowth` | **no production caller** (definition only at `pests.ts:1164`) | source-verified | advisory-only |
| `pestLossBand` | `pests.ts#pestSettlementEconomics:831`, `#pestTreatmentDecision:1105`, `observe-views.ts:3299` | source-verified | yes — feeds settlement economics |
| `projectResistanceTrajectory` | **no production caller** (definition only at `pests.ts:1294`) | source-verified | advisory-only |
| `pestTreatmentDecision` | `pests.ts#pestObservationAlerts:785`, `field-work-advisory.ts:176`, `info-economy.ts:744` | source-verified | yes — threshold observation/advisory |
| `pestSettlementEconomics` | `crop-completion-harvest.ts:1392`, `pests.ts#pestSettledValueFactor:718` | source-verified | yes — live settlement band |

## Complete trace

- **Public tool/action and schema:** `scout_field` publishes the advisory
  `epidemiology` block; `get_field_status`/`get_observation` publish the
  threshold alert and the yield-limiter advisory band. Schemas are the
  generated `inputSchema` (read tools keep identity/filter/paging keys).
- **Registration/availability:** `observeToolEntries` (`observe.ts`) and
  `observabilityToolEntries` (`observability.ts`) expose the read entries at
  phase `*`; no placeholder or shadow registration.
- **Handler:** `pestEpidemiologyAdvice` (`field-work-advisory.ts:116-259`)
  labels treatment estimates advisory, supplies `forecastUnavailableReason`
  past the horizon (`:191-197`), and calls `pestTreatmentDecision` **without**
  caller cost/efficacy overrides (`:176-181`).
- **Engine mutation:** advisory helpers are pure; no state written.
- **Scheduler/Night caller:** `pestObservationAlerts` is called on the
  observation tail (`observe-views.ts:5077`); `cropSprayWindowAlert` from
  `observe-alerts.ts:1444`. Neither runs on the settlement path.
- **Persisted state/invariants:** none for advisory helpers.
- **Observation/alert:** the FHB degree-day band is explicitly
  `advisoryOnly: true` with source text "... advisory, never settlement"
  (`observe-views.ts:3304-3310`); `ADVISORY_PROJECTION_BASIS` /
  `settlementInput: false` conventions apply to forecast/projection numbers.
- **Ledger/NAV settlement:** only `pestSettlementEconomics` / `pestLossBand`
  reach a lot's `pestEconomics` record and `pestSettledValueFactor`; these are
  state-derived, never caller-labelled.

## FHB-specific conclusion

The audit's two classic mistakes are avoided: these helpers are **not** counted
as live loss/resistance settlement, and the live path is **not** missing.
`pestSettlementEconomics` reaches harvest (`crop-completion-harvest.ts:1392`)
and `pestObservationAlerts` publishes (`observe-views.ts:5077`);
`agronomy.ts#fieldMoaResistance` compounds resistance through
`resistanceFactorAfterSpray` while `projectResistanceTrajectory` stays advisory.
The 0.3 maximum loss reaches the persisted lot through
`fusariumTimingAdjustment` and the daily quality floor (`pests.ts#pestQualityFloor`,
`agronomy.ts#fieldPestQuality`), not through a scouting report alone.

Residual caveat V-03 (FH-04, Low): `observe-views.ts:3295` calls
`pestDegreeDayPressure` for FHB without `leafWetnessHours`, so the advisory
band's magnitude is always 0 (disease infection needs wetness). It remains
advisory and is not a settlement defect.
