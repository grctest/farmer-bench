# 3. The advisory-only trap

## Scope

Establish from source which of the named helpers have production callers and which stay advisory.

## Evidence matrix

| Helper | Production callers (outside `pests.ts`) | Evidence | Classification |
|---|---|---|---|
| `pestDegreeDayPressure` | `field-work-advisory.ts#pestEpidemiologyAdvice` (forecast), `observe-views.ts` yield limiter, `observe-alerts.ts#pestForecastAlerts` | source-verified | advisory only |
| `pestDailyGrowth` | **none** (not in `src/` or `tests/`; listed in `scripts/unused-exports-baseline.json`) | source-verified | dead helper (advisory-shaped) |
| `pestLossBand` | `pests.ts#pestSettlementEconomics` (settlement) and `observe-views.ts` (advisory) | source-verified | live settlement + advisory |
| `projectResistanceTrajectory` | `tools/registry/observability.ts` (read-only) plus tests | source-verified | advisory only |
| `pestTreatmentDecision` | `field-work-advisory.ts` (scouting `treatment`), `info-economy.ts`, `observe-alerts.ts` | source-verified | advisory + persisted scouting decision |
| `pestSettlementEconomics` | `crop-completion-harvest.ts#applyHarvestCompletion` and `pestSettledValueFactor` | source-verified | live settlement |
| `economicThresholdPressure` | `wildlife.ts#economicThresholdForSpecies` (live floor), `pestTreatmentDecision` | source-verified | live |

## Trace

- **Live loss:** `pestSettlementEconomics` is only reached for a selected settlement profile at harvest; `pestLossBand` is its economics authority.
- **Live resistance:** `fieldMoaResistance`/`fieldMoaResistanceDetail` call `resistanceFactorAfterSpray`; `projectResistanceTrajectory` is never a source of settled state.
- **Alert path:** `pestObservationAlerts` uses `pestScoutingAccumulatedPressure` (persisted scouting history) and `pestTreatmentDecision`.
- **Resistance/loss not credited to advisory:** the advisory helpers do not write state.

## Status

- Evidence class: `source-verified`
- Outcome: **correctly separated, with one dead helper** (`pestDailyGrowth`)
- Related finding: F-05
