# Diagnostic truth and downstream disease cost

Covers `lat.md/environmental-systems.md#Worker safety` and `lat.md/livestock-systems.md#Disease
and health` (committed-artifact) against source (source-verified).

## Diagnostic

`runHealthDiagnostic` reads the same `vaccineEfficacy` and the same persisted records the
Night roll uses, so its report cannot disagree with the outcome. `get_herd_health_status`
and `healthProgrammeCoverage` publish the derived coverage; an empty programme returns 100
(no penalty), while overdue tasks raise a high-severity alert past 30 days.

## Downstream cost

An unprotected herd faces the ordinary disease hazard in
`advanceHerdDisease` (`src/farmbench/engine/livestock-disease.ts`): an annual risk converted
to a nightly probability, scaled by housing, density, vaccination coverage and programme
multipliers. A hit stamps severity, a 14-day window, quarantine and within-herd prevalence.
Mortality and production loss then flow through `advanceHerdForTick` into herd value, so
the unprotected herd takes an observable loss rather than a flag.

## Invariants

`assertStateInvariants` validates herd shape, health bounds and apiary contracts. Because
coverage is computed from records rather than stored as a claim, there is no persisted
coverage flag that could survive without evidence. See finding C-1 for the residual gap
(records are not cross-checked against fridge excursions).

## Observed outcome

The agent sees the degraded efficacy before vaccinating and the disease risk afterwards;
there is no free coverage flag.
