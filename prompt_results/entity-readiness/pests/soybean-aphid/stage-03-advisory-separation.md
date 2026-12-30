# Stage 3 — Advisory-only separation

**Status: Fully functional (source-verified).** Let me restate what is advisory and what is live:

| Helper | Live production caller(s) | Verdict |
|---|---|---|
| `pestDegreeDayPressure` | `field-work-advisory.ts:240` (scouting forecast), `observe-views.ts:4611` (`yieldLimiters` advisory), `observe-alerts.ts:2499` (`pestForecastAlerts`) | **advisory only** |
| `pestDailyGrowth` | none in `src/` (only `tests/`) | **advisory/dead** |
| `pestLossBand` | `pestSettlementEconomics` (`pests.ts:863`) → harvest/zone settlement; `observe-views.ts:4615` advisory | **live via settlement** |
| `projectResistanceTrajectory` | `observability.ts:3031` (pest-desk read) | **advisory only** |
| `pestTreatmentDecision` | `pestObservationAlerts` (`pests.ts:808`), `field-work-advisory.ts:184`, `info-economy.ts:825`, `observe-alerts.ts:4620` | **live threshold** |

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| `pestLossBand` prices settlement through `pestSettlementEconomics` | `pests.ts:852-880` → `crop-completion-harvest.ts:1474-1482`, `crop-zone-commit.ts:674-686` | source-verified |
| `pestTreatmentDecision` drives the threshold alert | `pests.ts:808` in `pestObservationAlerts`; alert published at `observe-views.ts:7640` | source-verified |
| `pestDegreeDayPressure` / `pestDailyGrowth` remain advisory | no settlement caller (rg across `src/`) | source-verified |
| `projectResistanceTrajectory` remains advisory | `observability.ts:3031` read only | source-verified |
| Advisory graph is labelled | `advisoryOnly: true` on `pestEpidemiologyAdvice`; `basis: 'advisory-projection'`, `settlementInput: false` in observation | source-verified |

## Trace

- **Scouting**: `pestEpidemiologyAdvice` (`field-work-advisory.ts:107`) returns `advisoryOnly: true`,
  `pressureSource: 'degree_day'` for insects, and a forecast from `pestDegreeDayPressure`.
- **Settlement**: `pestSettlementEconomics` calls `pestLossBand` and returns `valueFactor`.
- **Resistance**: `pestDegreeDayPressure` and `projectResistanceTrajectory` are never read by
  agronomy/harvest.
- **No caller-forged values**: the advisory path only reads state.

## Notes

- `pestDailyGrowth` has no production caller at all, so it is best described as a documented
  advisory helper with no live consumer. It does not settle anything.
- The `yieldLimiters` advisory degree-day list only includes `corn_rootworm` and
  `fusarium_head_blight` — `soybean_aphid` has no degree-day advisory row (F-08).
