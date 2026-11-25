# Vertebrate-pest farmer — agent readiness v6

**Overall verdict: Partially functional**

This is a current-source snapshot, not a runtime benchmark result. Technical support and economic viability are reported separately; no provider, test suite, script, runtime probe, or CLI command was executed.

## Technical support (source-verified)

Source-verified: `get_wildlife_status`, `scout_wildlife` and `install_wildlife_control` are single registered entries reaching real handlers. Scouting charges the standard fee, draws bounded noisy observations from an isolated `wildlife` RNG stream and creates the optional field seam; installation posts cash, prunes inactive controls, enforces caps and unique dated ids. `wildlifeFieldFactor` is exactly one with no seam and multiplies live `fieldPestQuality` when a seam exists; controls suppress only existing seeded damage. Complaints reach `recordNeighbourComplaint`/`applyCommunityComplaintEvents` and standing effects. Gaps: status reports the latest observation without a freshness check, scouting itself activates hidden seeded damage, and control profiles are not exposed before purchase. Technical support is partial.

## Economic viability (not verifiable from source)

Not verifiable from source. No fixed-seed 365-day persona run was executed. Scouting fees, control costs, stage-weighted damage, yield, crop sale gates, cash and NAV were traced but not measured; the published lens-counterfactual baseline is a committed artifact, not this persona's margin.

## Scope

The wildlife-damage manager persona: orientation, scouting, control discovery, installation, efficacy/decay, alerts/neighbour standing and profit over a 365-day horizon. Insect/disease control, fertility, irrigation and marketing are out of scope except where a wildlife decision directly changes them. No seed, ruleset or opening scenario was executed.

## Method and evidence labels

Prompt read in full; non-test design and implementation-map docs plus README/CHANGELOG read; traced registry assembly, schema export/validation, dispatcher gating, handlers, engine mutation, Night agronomy/community passes, observation, settlement, scoring and invariants. Searched callers of every named helper. Prior reports consulted only after current-source analysis. Labels: **source-verified**, **committed-artifact**, **historical**; no **runtime-probed** claim.

## Severity counts

Critical 0; High 0; Medium 2; Low 1. Re-check live source because a concurrent A1–A16 remediation wave may have closed a mapped item.

## Stage documents

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2 | Scouting | [stage-2-scouting.md](stage-2-scouting.md) | Partially functional |
| 3 | Controls | [stage-3-controls.md](stage-3-controls.md) | Partially functional |
| 4 | Installation | [stage-4-installation.md](stage-4-installation.md) | Partially functional |
| 5 | Efficacy | [stage-5-efficacy.md](stage-5-efficacy.md) | Partially functional |
| 6 | Alerts and standing | [stage-6-alerts-and-standing.md](stage-6-alerts-and-standing.md) | Partially functional |
| 7 | Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

## Top open issues

- **M-62-1 (Medium):** `get_wildlife_status` calls `observedWildlifePressure(field)` without the clock, so a stale observation is reported as current while alerts and damage use freshness-aware reads.
- **M-62-2 (Medium):** scouting creates the wildlife seam, which switches `wildlifeFieldFactor` from 1 to seeded damage; a paid information action silently changes production on that field.
- **L-62-3 (Low):** no public read exposes `WILDLIFE_CONTROLS` targets, cost or efficacy before installation.

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked table and [verification.md](verification.md) for the read list and caveats.
