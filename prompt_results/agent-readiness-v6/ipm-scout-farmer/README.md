# IPM threshold-scout farmer — agent readiness v6

**Overall verdict: Partially functional**

This is a current-source snapshot, not a runtime benchmark result. Technical support and economic viability are reported separately; no provider, test suite, script, or runtime probe was executed.

## Technical support (source-verified)

Source-verified: `get_field_status`, `get_scouting_history`, `get_observation`, `scout_field`, `scout_field_visit`, `spray_field`, `activate_work_order`, `release_beneficials` and weeder/hoe work-order tools are registered and reach real handlers. `scout_field` persists a treatment decision from `pestEpidemiologyAdvice` into `field.scoutingHistory`, and `sprayThresholdBlock` consumes that decision at booking so below-threshold sprays are refused; `fieldMoaResistance` gates extreme same-mode streaks; `applySprayWorkOrder` consumes inventory and applies efficacy/resistance; `beneficialFieldFactor` reaches `fieldPestQuality`. The two scouting paths disagree on what constitutes an economic threshold, and the projection helpers have no live caller. Technical support is partial.

## Economic viability (not verifiable from source)

Not verifiable from source. No fixed-seed 365-day persona run was executed; restraint-versus-calendar spray costs, avoided pest loss, grade/cash and NAV are unmeasured. The published reference is a committed artifact for the scripted driver, not this persona.

## Scope

The threshold-driven pest manager persona: scouting, degree-day/leaf-wetness thresholds, restrained spraying, beneficials/mechanical alternatives and resistance management, traced over a 365-day `standard` horizon. Sprayer hygiene, fertility, irrigation and marketing are out of scope. No seed, ruleset or opening scenario was executed.

## Method and evidence labels

Prompt read in full; all non-test design and implementation-map docs plus README/CHANGELOG read; traced registry assembly, schema export/validation, dispatcher gating, handlers, engine mutation, work-order booking/activation, Night pest pass, observation, ledger/NAV and invariants. Searched callers of scouting, epidemiology, resistance and alternative helpers. Prior audit reports were not used as authority. Labels: **source-verified**, **committed-artifact**, **historical**; no **runtime-probed** claim.

## Severity counts

Critical 0; High 1; Medium 0; Low 1. Re-check live source because a concurrent remediation wave may have closed a mapped item.

## Stage documents

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2 | Scouting | [stage-2-scouting.md](stage-2-scouting.md) | Not functional for threshold parity |
| 3 | Thresholds | [stage-3-thresholds.md](stage-3-thresholds.md) | Partially functional |
| 4 | Treatment | [stage-4-treatment.md](stage-4-treatment.md) | Partially functional |
| 5 | Alternatives | [stage-5-alternatives.md](stage-5-alternatives.md) | Partially functional |
| 6 | Trajectory | [stage-6-trajectory.md](stage-6-trajectory.md) | Partially functional |
| 7 | Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

## Top open issues


- **H-40-1 (High):** paid `scout_field_visit` writes a flat `SCOUTING_ECONOMIC_THRESHOLD=0.5` treatment decision into the same `field.scoutingHistory` that gates sprays, while free `scout_field` uses engine `pestTreatmentDecision` economics; the two paths can block or permit the same spray differently.
- **L-40-2 (Low):** `pestDegreeDayPressure`, `pestLossBand` and `projectResistanceTrajectory` are advisory helpers with no production caller.

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked table and [verification.md](verification.md) for the read list and caveats.
