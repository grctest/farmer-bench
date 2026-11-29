# Vertebrate-pest farmer — agent readiness v6 (current-source re-audit)

Re-audited 2026-11-29 against current `src/` and `lat.md/`. Every claimed gap was re-derived from source; no source, test, config, prompt, golden artifact or `lat.md/` file was modified.

**Overall verdict: Partially functional.** Technical support is partial (1 Medium); economic viability is not verifiable from source.

## Recorded persona context (intent, not executed)

Seed 1 (prompt example), ruleset `standard`, canonical opening with opt-in wildlife/field-work seams, 365-day horizon. No fixed-seed dispatcher probe was authorized, so runtime behavior is **not re-probed**. The committed scripted-year baseline is dated **committed-artifact** evidence, not this persona's margin.

## Technical support (source-verified)

`get_wildlife_status`, `scout_wildlife` and `install_wildlife_control` are single provider-visible registrations reaching real handlers. Scouting charges the standard fee, draws bounded noisy observations from the isolated `wildlife` RNG stream and appends bounded records; installation posts cash, prunes stale controls, enforces caps/unique ids, decays with habituation and supports an `enforcePayback` gate against a real `wildlifeTreatmentDecision`. `wildlifeFieldFactor` is exactly one without a seam and multiplies live `fieldPestQuality` when one exists; observations carry freshness via `freshWildlifeObservation`, alerts carry enabling tools, and control profiles are published in observation. Two prior gaps (stale status pressure, hidden control catalogue) and M-62-2 (advisory-only payback) are closed. **Remaining gap (M-62-1):** scouting creates `field.wildlife`, switching on hidden seeded damage — a paid information action changes production, although an all-zero observation skips seam creation.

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

- **M-62-1 (Medium):** scouting creates `field.wildlife`, switching `wildlifeFieldFactor` from 1 to hidden seeded damage; a paid information action changes production.

## Now-fixed items (verified closed in current source)

- **M-62-2:** `wildlifeTreatmentDecision` returns a real `treat`/`economicThreshold`/`netBenefitCentsPerAcre`; status publishes these and `install_wildlife_control` accepts `enforcePayback`.
- **Stale status pressure:** `freshWildlifeObservation` backs the status read.
- **Hidden control catalogue:** `WILDLIFE_CONTROLS` profiles are published in observation and status.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
