# Stage 2 — Acres removed (conservation easement)

Verdict: **Fully functional** [source-verified].

- `croppingAcresForLandEnterprise` subtracts `field.enrolledAcres` and `croppingAcresZoneIds` drops zones past the remaining croppable acres.
- `agronomy.ts#cropFullyCommittedForField` skips crop development on a fully committed field, so exclusion reaches planting, not only a report.
- Field `enterpriseUse` is set while enrolled and cleared on termination.
- Trace: `land-enterprises.ts#croppingAcresForLandEnterprise`, `crop-zones.ts#croppingAcresZoneIds`, `agronomy.ts#cropFullyCommittedForField`.
