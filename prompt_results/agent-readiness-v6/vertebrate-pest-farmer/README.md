# Vertebrate-pest farmer — agent readiness v6 (current-source snapshot)

**Overall verdict: Partially functional.** Technical support is partial (1 Medium); economic viability is not verifiable from source.

The assigned prompt, non-test `lat.md/` design/implementation-map docs, `README.md` and `CHANGELOG.md` were read, then all claims were re-derived from current source. No `bun test`, full check chain, script, CLI, fixed-seed dispatcher probe or live provider was run. Evidence labels are **source-verified**, **committed-artifact** and **historical**; no **runtime-probed** claim.

## Recorded persona context (intent, not executed)

Seed 1 (prompt example), ruleset `standard`, canonical opening with opt-in wildlife/field-work seams, 365-day horizon. No run performed.

## Technical support (source-verified)

`get_wildlife_status`, `scout_wildlife` and `install_wildlife_control` are single registrations reaching real handlers. Scouting charges the standard fee, draws bounded noisy observations from an isolated `wildlife` RNG stream and appends bounded records; installation posts cash, prunes stale controls, enforces caps and unique ids, decays with habituation, and now supports an `enforcePayback` gate. `wildlifeFieldFactor` is exactly one without a seam and multiplies live `fieldPestQuality` when one exists; observations carry freshness and alerts carry enabling tools; control profiles are published in observation. Two prior findings are now fixed: stale status pressure (`freshWildlifeObservation`) and hidden control catalogue. **Remaining gap (M-62-1):** scouting creates `field.wildlife`, which switches on hidden seeded damage — a paid information action changes production.

**Now fixed since the prior deliverable:** M-62-2 — `wildlifeTreatmentDecision` no longer has an advisory-only payback flag; status publishes a real `economicThreshold`, `economicPayback` and `netBenefitCentsPerAcre`, and installation enforces payback when requested.

## Economic viability (not verifiable from source)

No fixed-seed 365-day persona run was executed. Scouting fees, control costs, stage-weighted damage, yield, sale gates, cash and NAV were traced but not measured.

## Stage documents

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 | Scouting | [stage-2-scouting.md](stage-2-scouting.md) | Partially functional |
| 3 | Controls | [stage-3-controls.md](stage-3-controls.md) | Fully functional |
| 4 | Installation | [stage-4-installation.md](stage-4-installation.md) | Fully functional |
| 5 | Efficacy | [stage-5-efficacy.md](stage-5-efficacy.md) | Partially functional |
| 6 | Alerts and standing | [stage-6-alerts-and-standing.md](stage-6-alerts-and-standing.md) | Fully functional |
| 7 | Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

## Severity counts

Critical 0; High 0; Medium 1; Low 0. Total open findings: 1.

## Top open issues

- **M-62-1 (Medium):** scouting creates `field.wildlife`, switching `wildlifeFieldFactor` from 1 to seeded damage; a paid information action changes production.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
