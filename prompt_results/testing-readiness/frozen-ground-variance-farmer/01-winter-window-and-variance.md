# Winter window and the variance attestation

Covers `lat.md/environmental-systems.md#Manure application` and
`lat.md/compliance-trade.md#Compliance filings` (committed-artifact) against source
(source-verified).

## Rule

`manureWinterSpreadAssessment` (`src/farmbench/engine/manure-application.ts:204`) applies
only to liquid manure from a CFO above 500 AU. It splits the snow-covered window (Dec 21–Apr 1)
from the frozen-ground window (Feb 1–Apr 1) through `MANURE_WINTER_RULES`, and returns
`applicable`, `prohibited`, `reasons`, `emergencyVariance` and a `basis` string.

## Who supplies the variance

In the live `apply_manure` handler (`src/farmbench/tools/registry/manure.ts`):

- a caller `emergencyDnrVariance`/`emergency_dnr_variance` is pushed to `ignoredArgs`;
- `emergencyDnrVariance` is computed by `manureVarianceActive(state, clock.yearIndex)`
  (`manure-application.ts:182`), which requires a persisted
  `{kind: 'emergency_dnr_variance', issuedYearIndex}` record for the current year;
- snow cover and ground-frozen are recomputed from seeded weather and field soil
  temperature, and caller-supplied values are echoed as ignored.

The same state-derived variance is used by the manure-storage path
(`src/farmbench/engine/manure-storage.ts:1072`).

## Observed outcome

A caller string or boolean cannot authorise a winter spread. Without a state variance the
spread is prohibited (or priced as a breach); with one, the emergency basis is reported in
`basis`.
