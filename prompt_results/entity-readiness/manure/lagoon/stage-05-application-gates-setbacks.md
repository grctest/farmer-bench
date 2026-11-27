# Stage 05 — Application gates and setbacks — manure lagoon

Gate classification: **Partial (F-04)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: 30/30/90 m and 200/50/800 ft tables | `manure-application.ts#MANURE_SETBACK_M:527-531`, `#MANURE_SETBACK_FT:540-546` |
| source-verified: winter windows and liquid-CFO >500 AU applicability | `manure-application.ts:142-160`, `:172-248` |
| source-verified: breach → `efficacyFactor 0.5` + violation, no block | `manure.ts:397-540`, `manure-application.ts:641-654` |
| source-verified: fines settled in inspection lottery | `finance/compliance-night.ts:57-85`, `compliance.ts:764-766` |
| source-verified: caller-forged variance/water class/mitigation | `manure.ts:302-362`, `:417-427`, `:473-494` |

## Full implementation trace

Public tool/action: `apply_manure` (field_work, `*`).

Schema/registration: one entry at `manure.ts:647-659`, all aliases admitted.

Availability: field + herd + positive kg + valid method + acres ≤ field acres; no gate precondition.

Handler → engine mutation: state-derived AU (`manureManagementStatus`) selects calibrated winter assessment; weather-derived snow/frozen flags; each breach multiplies efficacy and calls `recordViolation`; record keeps gross nutrients plus efficacy; scaled nutrients and organic matter are applied; herd and facility inventories are debited.

Scheduler/Night: inspection lottery prices violations later in the finance Night.

Observation/alert: warnings in tool data; no `buildObservation` alert.

Ledger/NAV/settlement: no direct fine; probabilistic `fines`/`cash` posting at Night.

Invariants: `validateManureApplicationRecordUnits` throws on unit mismatch before commit.

Evidence class: source-verified; no runtime probe.

## Conclusion

Lagoon liquid manure (swine/dairy profiles) does reach the calibrated winter branch, but `emergencyDnrVariance` is an unauthenticated boolean and setback class/mitigation are caller inputs, so the "prohibition" is a risk price rather than a hard gate.
