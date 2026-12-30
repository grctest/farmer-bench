# Stage 3 — Advisory-only separation

## Scope

Which of `pestDegreeDayPressure`, `pestDailyGrowth`, `pestLossBand`, `projectResistanceTrajectory`
and `pestTreatmentDecision` have production callers; whether the advisory helpers are labelled as
advisory and not credited as settlement.

## Evidence matrix

| Helper | Production callers | Role | Class |
|---|---|---|---|
| `pestDegreeDayPressure` (`pests.ts:1039`) | `field-work-advisory.ts:240` (advice/forecast), `observe-alerts.ts:2499` (forecast alert), `observe-views.ts:4611` (harvest explain, `advisoryOnly: true`) | advisory only | source-verified |
| `pestDailyGrowth` (`pests.ts:1186`) | **none** — no non-test or test caller anywhere in `src/`/`tests/` | dead export | source-verified |
| `pestLossBand` (`pests.ts:1256`) | `pestSettlementEconomics` (`pests.ts:863`) → `crop-completion-harvest.ts:1477`, `crop-zone-commit.ts`; `pestTreatmentDecision`; `observe-views.ts:4615` | settlement (loss band) + observation | source-verified |
| `projectResistanceTrajectory` (`pests.ts:1308`) | `observability.ts:3031` (`get_spray_stop_status.resistanceTrajectory`) | advisory projection only | source-verified |
| `pestTreatmentDecision` (`pests.ts:1097`) | `field-work-advisory.ts:184`, `info-economy.ts:825`, `observe-alerts.ts:4620`, `pests.ts:808` (`pestObservationAlerts`) | live observation/advice | source-verified |
| `pestAdvisoryPressure` (`pests.ts:1059`) | `field-work-advisory.ts:171` | advisory only | source-verified |

## Labelling check

- `pestEpidemiologyAdvice` returns `advisoryOnly: true` (`field-work-advisory.ts:272`) and
  `pressureSource: 'degree_day' | 'persisted_infection'`.
- `pestObservationAlerts` returns `basis: 'advisory-projection'`, `settlementInput: false` and
  `valueBasis: 'provisional_flat_proxy'` when the catalog price/yield row is absent
  (`pests.ts:828-834`).
- `observe-views.ts` harvest explain marks degree-day band entries `advisoryOnly: true`
  (`observe-views.ts:4622`).
- `pestLossBand` is genuinely settlement-consumed via `pestSettlementEconomics`, so it is correct
  not to treat it as advisory-only.
- The `potato_pvy`/`potato_blackleg` keys themselves are never settlement-selected (stage 4), so
  they cannot be credited as working loss or resistance.

## Finding

- F-07 (Medium): `pestDailyGrowth` is documented as an advisory helper but has no caller at all
  (neither the advisory path nor tests). The prompt's assumption that the
  `field-work-advisory.ts#pestEpidemiologyAdvice` path calls it is not borne out by the current
  source.

## Stage verdict

**Functional as a disclosure boundary** — advisory versus settlement separation is real; however
the entity's advisory path is thinner than documented (`pestDailyGrowth` is dead).
