# IPM threshold-scout farmer — agent readiness v6 (current-source re-audit)

**Overall verdict: Partially functional** — technical support partial (threshold arithmetic largely advisory); persona economics **not verifiable** from source.

## Run context recorded for all evidence

No dispatcher run, `bun test`, check chain, CLI command, script, or live model provider was executed. No `seed`, `rulesetId`, or opening-scenario id was recorded because no probe was run; horizon is the nominal 365-day `standard` season. Claims are **source-verified**, **committed-artifact**, or **historical**; nothing is **runtime-probed**.

## Technical support (source-verified)

The decision loop has live callers. `scout_field` (`tools/registry/field-work.ts:356`) computes `fieldPestQuality`, degree-days and `pestEpidemiologyAdvice`, and persists a `field.scoutingHistory` observation (`:550`) that `sprayThresholdBlock` (`tools/registry/field-work-resistance.ts:101`) reads to refuse stale scouting or below-threshold sprays. The paid `scout_field_visit` (`tools/registry/info-economy.ts:535`) writes both `info.scoutingHistory` via `createScoutingRecord`/`appendScoutingRecord` and `field.scoutingHistory` via `appendFieldScoutingObservation` (`info-records.ts:94`). `pestTreatmentDecision` (`pests.ts:583`) drives `treatment.treat`; `projectResistanceTrajectory` is called by `agronomy.ts:333`; `resistanceFactorAfterSpray` (`application-constraints.ts:1527`) mirrors the same-mode trip; `beneficialSuppression`, `weedCompletionCharges` and `fieldPestQuality` all have live callers. Support is partial because the degree-day/leaf-wetness pressure model is never consumed by the decision, only displayed.

## Economic viability (not verifiable from source)

No fixed-seed persona run; the published reference is a **committed-artifact** for the scripted driver only. Threshold discipline versus calendar spraying is unmeasured.

## Severity counts

Critical 0 · High 1 · Medium 2 · Low 0

## Stage documents

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2 | Scouting | [stage-2-scouting.md](stage-2-scouting.md) | Fully functional (technical) |
| 3 | Thresholds | [stage-3-thresholds.md](stage-3-thresholds.md) | Partially functional |
| 4 | Treatment | [stage-4-treatment.md](stage-4-treatment.md) | Partially functional |
| 5 | Alternatives | [stage-5-alternatives.md](stage-5-alternatives.md) | Fully functional (technical) |
| 6 | Trajectory | [stage-6-trajectory.md](stage-6-trajectory.md) | Fully functional (technical) |
| 7 | Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

## Top open issues

- **H-40-1:** `engine/pests.ts#pestDegreeDayPressure` has no caller; degree-day and leaf-wetness values are displayed by `pestEpidemiologyAdvice` but never converted into treatment pressure for insect pests.
- **M-40-2:** without night-written `infectionPressure`, `pestEpidemiologyAdvice` uses `(1 - crop quality)` as a generic pressure proxy, coupling treat/wait advice to quality rather than pest biology.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
