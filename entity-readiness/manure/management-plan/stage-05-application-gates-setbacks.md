# Stage 05 — Application gates and setbacks — MMP

Gate classification: **Partial (F-04)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: 30/30/90 m and 200/50/800 ft tables | `manure-application.ts:527-546` |
| source-verified: winter windows for liquid CFO >500 AU | `manure-application.ts:142-248` |
| source-verified: MMP status supplies the AU used by the gate | `tools/registry/manure.ts:289-295` |
| source-verified: synthetic-N threshold enforcement disabled | `manure-management.ts:45-49`, `manure-management.ts:318-320` |
| source-verified: breach remains committable with efficacy cut | `manure.ts:397-540` |

## Full implementation trace

Public tool/action: `apply_manure`; `get_mmp_status`.

Schema/registration: single `apply_manure` entry; all gate aliases admitted.

Availability: field/herd/kg/method checks; no MMP filing precondition.

Handler → engine mutation: `manureManagementStatus` supplies state-derived `animalUnitCapacity` for the calibrated winter branch; caller AU ignored and echoed; violations recorded for inspection lottery; nutrients scaled.

Scheduler/Night: inspection lottery settles violations in finance Night.

Observation/alert: warnings in tool data; no MMP-linked alert.

Ledger/NAV/settlement: no direct fine at application.

Invariants: record unit validation; synthetic-N threshold explicitly disabled.

Evidence class: source-verified; no runtime probe.

## Conclusion

MMP state participates in the calibrated winter gate only as an animal-unit input. Synthetic-N threshold enforcement is deliberately disabled by `MMP_CALIBRATED_FRAMEWORK`, so no statutory N cap is enforced; the prompt's setback/winter requirement is satisfied only as a risk-priced, caller-overridable gate (F-04).
