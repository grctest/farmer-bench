# Weather-damage-to-panels farmer — readiness audit

Narrow lens: extreme weather damaging structures, so hail, derecho and blizzard
do not silently destroy panel and building value. Fixed setup: seed 42, current
ruleset, "standard diversified farm", 365 days. Runtime **not re-probed**.

## Overall verdict

**Partially functional.** (original verdict -> enhanced verdict: Partially functional -> Partially functional)

Storm and flood paths do reach structure condition, resale value and (for energy sites) settled capacity, and repair tools exist. But panel exposure is farm-wide and swath-blind: the seeded hail swath that spares a neighbouring field does not gate which structures are damaged, and calibrated-extreme metadata is largely advisory.

## Technical vs economic result

- Technical: structure condition writes are canonical (`applyStructureConditionWrite`), energy capacity factor reads condition, and repair paths exist.
- Economic: damage lowers NAV and energy revenue, but exposure is not tied to the agent's siting choices, so it is only partly consequential.

## Enhancement pass

Re-verified against current source (no runtime probe). 4 original findings -> 2 confirmed, 2 corrected, 0 invalidated, 1 new (NEW-01: fire is applied twice). H1 stands as the main defect; its fix needs the structure-to-field association first. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Stage documents

| Stage | Document | Verdict |
| --- | --- | --- |
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 Extreme signal | [stage-2-extreme-signal.md](stage-2-extreme-signal.md) | Partially functional |
| 3 Hail swath | [stage-3-hail-swath.md](stage-3-hail-swath.md) | Partially functional |
| 4 Event registration | [stage-4-event-registration.md](stage-4-event-registration.md) | Partially functional |
| 5 Structure entry | [stage-5-structure-entry.md](stage-5-structure-entry.md) | Fully functional |
| 6 NAV haircut | [stage-6-nav-haircut.md](stage-6-nav-haircut.md) | Fully functional |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Partially functional |

## Findings summary

Original: 1 High, 2 Medium, 1 Low. Enhanced: 1 High, 2 Medium, 2 Low
(M2 Medium -> Low; NEW-01 Medium added). See
[findings-and-fixes.md](findings-and-fixes.md); method in
[verification.md](verification.md).
