# Beneficial-insects farmer — agent readiness v6

**Overall verdict: Partially functional**

This is a current-source snapshot, not a runtime benchmark result. Technical support and economic viability are reported separately; no provider, test suite, script, runtime probe, or CLI command was executed.

## Technical support (source-verified)

Source-verified: `release_beneficials` and `manage_greenhouse action=beneficials` are registered and reach real handlers that post cash, append bounded dated field records and increment a greenhouse counter. `beneficialSuppression` matches target pest ids and computes strongest-efficacy suppression capped at 0.4; `fieldPestSuppression` feeds `fieldPestQuality` in `createAgronomySystem`; sprays clear active releases; no-release fields stay at factor 1. Three material gaps remain: `fieldPestSuppression` min-reduces across all three published pest guilds, so a single release never changes live crop quality although the tool reports a positive suppression; no public read exposes beneficial profiles, active releases or persistence; and expired releases are never pruned, so the six-record cap permanently blocks repeat cycles. Technical support is partial.

## Economic viability (not verifiable from source)

Not verifiable from source. No fixed-seed 365-day persona run was executed. Release spend, avoided spray/REI/drift/resistance/fuel costs, yield and NAV were traced but not measured; the counterfactual lens harness is a committed artifact, not proof of this persona's margin.

## Scope

The biological-control releaser persona: discovering guilds/profiles, buying and timing beneficial releases, pest-specific suppression and crop quality, neutral fields/winter rollover, spray interplay and profit over a 365-day horizon. Sprayer calibration, fertility, irrigation and marketing are out of scope. No seed, ruleset or opening scenario was executed.

## Method and evidence labels

Prompt read in full; non-test design and implementation-map docs plus README/CHANGELOG read; traced registry assembly, schema export/validation, dispatcher gating, handlers, engine mutation, Night agronomy/greenhouse passes, observation, settlement, scoring and invariants. Searched every caller of the named helpers. Prior reports consulted only after current-source analysis. Labels: **source-verified**, **committed-artifact**, **historical**; no **runtime-probed** claim.

## Severity counts

Critical 0; High 1; Medium 2; Low 1. Re-check live source because a concurrent A1–A16 remediation wave may have closed a mapped item.

## Stage documents

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2 | Profiles | [stage-2-profiles.md](stage-2-profiles.md) | Not functional for pre-spend discovery |
| 3 | Release | [stage-3-release.md](stage-3-release.md) | Partially functional |
| 4 | Suppression | [stage-4-suppression.md](stage-4-suppression.md) | Not functional for single-release suppression |
| 5 | Neutrality | [stage-5-neutrality.md](stage-5-neutrality.md) | Partially functional |
| 6 | Spray interplay | [stage-6-spray-interplay.md](stage-6-spray-interplay.md) | Partially functional |
| 7 | Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

## Top open issues

- **H-61-1 (High):** `fieldPestSuppression` min-reduces `beneficialSuppression` over all three guild ids; no single beneficial targets all three, so one release leaves live crop quality unchanged while `release_beneficials` reports a positive `suppression`.
- **M-61-2 (Medium):** no public read exposes targets, efficacy, cost, persistence, active releases or remaining window; `BENEFICIAL_PROFILES` is only read inside the release handler.
- **M-61-3 (Medium):** `releaseBeneficials` never prunes expired/winter releases before the cap check, so six historical releases permanently block the field.
- **L-61-4 (Low):** the greenhouse beneficial counter is unbounded and undated, so disease suppression never decays or resets across seasons.

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked table and [verification.md](verification.md) for the read list and caveats.
