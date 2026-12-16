# Stage 4 - Outbreak (seeded infection, quarantine, reportable order)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `manage_livestock {report_disease, reportable_disease, disease_order}` registered once. |
| Reachable | pass | Requires a herd with disease or a reportable-pathogen order. |
| Executed | pass | `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` progresses infection from seeded pressure/severity; `HERD_PATHOGENS` is a closed set; detailed herds use `src/farmbench/engine/livestock-cohorts.ts#advanceAnimalsSeir`.
| Effective | pass | `src/farmbench/engine/livestock-reportable.ts#orderStandstill` validates the pathogen against `REPORTABLE_PATHOGENS` and sets `quarantined`, `daysRemaining` and calibrated radii; duration is state-owned for calibrated pathogens and caller `standstillDays` is echoed as ignored.
| Observable / recoverable | pass | Standstill status and notices are published; depopulation order is a separate action.
| Settled / durable | pass | Disease persists across ticks; mortality settles in the herd tick.
| Repeatable / economical | pass | Multiple pathogens handled per herd over a season.

## Trace

- Tools: report/order actions.
- Engine: `advanceHerdDisease`, `orderStandstill`, `REPORTABLE_PATHOGENS`, `REPORTABLE_STANDSTILL_DAYS`, `advanceAnimalsSeir`.
- Night caller: `advanceHerdForTick`/`advanceHerdDetail`.
- Persisted state: `herd.disease` (pathogen, severity, daysRemaining, radii, quarantine).
- Observation/alert: standstill/disease notices.
- Ledger/NAV: mortality value loss.
- Exact symbols as above.

## Notes

A caller-created order is distinguished from a live outbreak by the persisted disease record and its calibrated source. No defect found.
