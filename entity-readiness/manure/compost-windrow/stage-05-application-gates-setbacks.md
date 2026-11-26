# Stage 05 — Application gates and setbacks — compost windrow

Gate classification: **Partial (F-12)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: setback/winter helpers exist | `manure-application.ts#manureSetbackCheck:597-654`, `#manureWinterSpreadAssessment:172-248` |
| source-verified: `apply_manure` consumes them | `tools/registry/manure.ts:397-540` |
| source-verified/absent: `applyFinishedCompost` calls neither | `manure-storage.ts:664-714` (only `applySoilAmendment` + `calculateManureNutrients`) |
| source-verified: 30/30/90 m, 200/50/800 ft bands | `manure-application.ts:527-546` |

## Full implementation trace

Public tool/action: `manage_manure action:apply` (windrow→field); `apply_manure` (herd→field).

Schema/registration: both single entries; windrow apply has no optional setback/winter keys.

Availability: cured windrow + field + cash for amendment.

Handler → engine mutation: soil amendment record + N/P/K; no violation recorded, no efficacy factor.

Scheduler/Night: none for this gate.

Observation/alert: no warnings returned.

Ledger/NAV/settlement: amendment cost posted once.

Invariants: soil state validated.

Evidence class: source-verified; no runtime probe.

## Conclusion

The calibrated setback/winter machinery exists and works for `apply_manure`, but the compost-windrow land-return path does not call it. A finished-compost spread on frozen ground next to a waterbody succeeds with full efficacy and no violation.
