# Stage 3 — The advisory-only trap

**Status:** PASS on separation; one dead helper (F-06)

## Claim

Advisory-only helpers are not credited as settlement. Verified call graph
below. `pestDailyGrowth` has no caller at all (it is dead, not the advisory
path) and `projectResistanceTrajectory` is exposed only through an observability
tool.

## Evidence matrix

| Symbol | Current production caller(s) | Settlement? | Class |
|---|---|---|---|
| `pestDegreeDayPressure` (`pests.ts:1039`) | `field-work-advisory.ts:240` (1-day advisory forecast); `observe-views.ts:4611` (`harvestExplainView` `advisoryOnly` yield limiter); `observe-alerts.ts:2499` (`pestForecastAlerts`); tests | No — advisory only | source-verified |
| `pestDailyGrowth` (`pests.ts:1186`) | **none** in `src/` or `tests/` (grep `pestDailyGrowth` returns only the declaration and the prompt text) | No — dead helper | source-verified |
| `pestLossBand` (`pests.ts:1256`) | `pestSettlementEconomics` (`pests.ts:863`), `pestTreatmentDecision` (`pests.ts:1129`), `observe-views.ts:4615` | **Yes** through `pestSettlementEconomics` and `pestTreatmentDecision`; for potato, the `pestEconomics` object is persisted on the lot (`crop-completion-harvest.ts:1474`, `:1666`) but `pestSettledValueFactor` is bypassed for disease profiles (see F-07) | source-verified |
| `projectResistanceTrajectory` (`pests.ts:1308`) | `tools/registry/observability.ts:3031` (`resistanceTrajectory` readout); tests | No — advisory projection | source-verified |
| `pestTreatmentDecision` (`pests.ts:1097`) | `pestObservationAlerts` (`pests.ts:749`), `field-work-advisory.ts:164`, `observe-alerts.ts:4619` desk read | Drives alerts and scouting advice (not a direct ledger mutation) | source-verified |
| `pestSettlementEconomics` (`pests.ts:852`) | `crop-completion-harvest.ts:1477` (`pestEconomics` on the lot), `crop-completion-harvest.ts:1448` (`pestSettledValueFactor`) | Yes — persisted on the lot; value factor applies only to non-disease profiles | source-verified |
| `pestAdvisoryPressure` (`pests.ts:1059`) | `field-work-advisory.ts:171` | Advisory only | source-verified |

## Trace

- Live resistance: `agronomy.ts#fieldMoaResistance` (see stage 7) rebuilds the
  per-mode factor from completed work orders with
  `resistanceFactorAfterSpray`, then `fieldPestQuality` consumes it as
  `Math.min(0.5, resistance)`. `projectResistanceTrajectory` remains a
  hypothetical multi-season calculator.
- Live alerts: `field-work.ts` `scout_field` writes a scouting entry with
  `treatment {treat, economicThreshold, currentPressure, profileId}`;
  `pestObservationAlerts` re-derives `pestTreatmentDecision` and raises a
  `spray_field` alert; `observe-views.ts` spreads it into observation alerts.

## Notes

- The prior audit's premise "all helpers advisory-only" is stale and is **not**
  repeated. Current source has a live settlement path (stage 4).
- `pestDailyGrowth` is a leftover; see F-06. It is *not* called by
  `pestEpidemiologyAdvice` (the advisory path uses `pestAdvisoryPressure`).
