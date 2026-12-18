# Stage 5 — Economic threshold and treatment

**Verdict: Partially functional.** The formula, spray work order and all
label/PHI/REI/buffer/calibration gates are live and use state-derived economics;
the *actionable alert* prices the threshold with a flat crop-value fallback
because its only caller passes no catalog (SA-01, High). Evidence class:
**source-verified** (static; no runtime probe).

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed — threshold formula live | Pass | `pests.ts#economicThresholdPressure:1124–1161` = `clamp(cost/(cropValue×maxLoss×efficacy),0,1)` (1152–1160); caller `#pestTreatmentDecision:1098`, `wildlife.ts:328` | source-verified |
| Reachable — gate prerequisites | Pass | `spray_field` requires inventory product + rate, fresh pest-scoped scouting (`field-work-resistance.ts#sprayThresholdBlock:118–219`), capable machine/operator auto-bind or QUEUED (`field-work.ts:375`) | source-verified |
| Executed — work order binds resources | Pass | `createSprayWorkOrder` and `maybeActivateCropWorkOrder` (`lat.md/tool-domains.md:45`); activation re-derives capacity and label context (`lat.md/tool-plumbing.md:49`) | source-verified |
| Effective — charges profile cost from state | Pass | `pests.ts#pestTreatmentChargeCents:295–303`; `agronomy.ts#weedCompletionCharges:827–835` resolves insect guild → aphid profile → `2,200¢/acre` | source-verified |
| Effective — no caller-supplied efficacy/cost | Pass | `pestTreatmentDecision` optional cost/efficacy overrides exist but no tool caller supplies them (`field-work-advisory.ts:176`, `info-economy.ts:744`, `pests.ts:785`); `pestLossBand` settlement uses profile defaults (`pests.ts:1251–1258`) | source-verified |
| Label / PHI / REI / buffer / calibration | Pass | `field-work.ts:385–460` — closed work window, `sprayDriftDecision`, `LABEL_RATE_EXCEEDED`, `DUPLICATE_SPRAY`; `createSprayWorkOrder` applies `work-order-label-checks.ts#BLOCKING_LABEL_REASONS` (PHI/REI/PLANT_BACK/BUFFER/CROP_UNLABELED) | source-verified |
| Observable — threshold disclosed | Partial | `scout_field` / `pestEpidemiologyAdvice` disclose true economic threshold with catalog value; `pestObservationAlerts` alert threshold uses flat `100_000` (SA-01) | source-verified |
| Settled — ledger posts once | Pass | `agronomy.ts#weedCompletionCharges` dedupe by order id (781–789, 839); `crop-operations.ts#applySprayWorkOrder` keyed by order id (`lat.md/crop-operations.md:102`) | source-verified |
| Repeatable / economical | Not probed | no fixed-seed treated-vs-untreated lane (SA-05) | source-verified (limitation) |

## Complete trace

- **Public tool/action and schema:** `spray_field` (`field_work`, M/A/E, order 15,
  `fieldId`, `product_id`/`productId`, `rate_l_ac`/`rateLPerAcre`, ticket/setup
  aliases); `scout_field` (order 17.5) supplies the fresh scouting gate;
  `activate_work_order` binds a queued order. Provider-facing schema is closed per
  tool with aliases (`lat.md/tool-catalog.md:166–168`).
- **Registration and availability:** `fieldWorkToolEntries` assembled once;
  `availableToolsForState` applies phase/domain gates; no duplicate `spray_field`.
- **Handler:** `field-work.ts#spray_field.invoke:382–464` — window block → drift →
  `sprayThresholdBlock` → label rate → duplicate → `createSprayWorkOrder` →
  `withRecordedSprayMode`.
- **Engine mutation:** a work order is created/queued; on completion
  `agronomy.ts#weedCompletionCharges` charges `pestTreatmentChargeCents(aphidProfile,
  acres)` and `crop-operations.ts#applySprayWorkOrder` stamps residue, resistance
  and efficacy (`lat.md/compliance-trade.md:121`).
- **Scheduler/Night caller:** `tick.ts` scheduler slot completes orders; Night
  agronomy charges the order and re-computes `fieldPestQuality` with the post-spray
  reset (`agronomy.ts:1071–1088`).
- **Persisted state and invariants:** completed spray `effectData` includes
  `productId`, `rateLPerAcre`, `modeOfAction`, stage snapshot; ledger postings
  tagged by order id; `state/invariants.ts` bounds resistance.
- **Observation/alert:** `pests.ts#pestObservationAlerts:735–800` emits
  `pest:threshold:<field>:soybean_aphid` with `enablingTool:'spray_field'`;
  `observe-alerts.ts#pestForecastAlerts:2204–2219` recommends `scout_field`.
- **Ledger/NAV settlement:** debit `crop_protection`, credit `cash` for the
  release/spray; `2,200¢/acre` is engine-owned and not caller-settable.
- **Exact source symbols:** `pests.ts#economicThresholdPressure:1124`,
  `#pestTreatmentDecision:1065`, `#pestTreatmentChargeCents:295`,
  `#pestObservationAlerts:735`; `field-work.ts:367–465,696–...`;
  `field-work-resistance.ts#sprayThresholdBlock:118`;
  `agronomy.ts#weedCompletionCharges:776`; `wildlife.ts:320–337`.

## Finding

**SA-01 (High).** `observe-views.ts:5077` calls `pestObservationAlerts(state)`
with no catalog, so `pests.ts:780–789` falls back to `PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE
= 100_000` instead of soybean's `80,500¢/ac`; the alert threshold is `0.1375` vs
the true `0.171`. Fix: pass the crops catalog into the observation slice and keep
`pestCropValueCentsPerAcre` as the single authority; suppress/label the treat
decision when no catalog is available. Positive/negative regressions in
[findings-and-fixes.md](findings-and-fixes.md).
