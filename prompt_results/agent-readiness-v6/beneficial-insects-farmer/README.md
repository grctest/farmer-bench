# Beneficial-insects farmer — agent readiness v6 (current-source snapshot)

**Overall verdict: Partially functional.** Technical support is partial (1 Medium, 1 Low); economic viability is not verifiable from source.

The assigned prompt, non-test `lat.md/` design/implementation-map docs, `README.md` and `CHANGELOG.md` were read, then every claim was re-derived from current source. No `bun test`, full check chain, script, CLI, fixed-seed dispatcher probe or live provider was run. Claims are **source-verified**, **committed-artifact** or **historical**; no **runtime-probed** claim is made.

## Recorded persona context (intent, not executed)

Seed 1 (prompt example), ruleset `standard` (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`), canonical opening with `field_work`/greenhouse seams, 365-day horizon (`src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`). No run performed.

## Technical support (source-verified)

`release_beneficials` and `manage_greenhouse action=beneficials` are single registrations reaching real handlers that post cash, consume optional persisted lots, append bounded, year-aware release records and increment a capped greenhouse counter. Static profiles are published in `buildObservation` and active releases in the field projection, both from the same authority settlement uses. Crop-relevant suppression replaced the earlier catalog-wide minimum, inactive releases are pruned before the cap check, and ids are unique. Remaining gaps: the settlement caller `fieldPestSuppression` does not narrow suppression to pests actually active on the field (`activePestIds` is supported but never passed), and the greenhouse counter is capped but undated so it never decays or resets at year rollover.

**Now fixed since the prior deliverable (verified closed in current source):** H-61-1 (catalog-wide minimum), M-61-2 (no profile discovery), M-61-3 (expired releases exhausting the cap).

## Economic viability (not verifiable from source)

No fixed-seed 365-day persona run was executed. Release spend, avoided spray costs, yield, sale gates and NAV were traced but not measured; the lens harness baseline is a committed artifact, not this persona's margin.

## Stage documents

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 | Profiles | [stage-2-profiles.md](stage-2-profiles.md) | Fully functional |
| 3 | Release | [stage-3-release.md](stage-3-release.md) | Partially functional |
| 4 | Suppression | [stage-4-suppression.md](stage-4-suppression.md) | Partially functional |
| 5 | Neutrality | [stage-5-neutrality.md](stage-5-neutrality.md) | Partially functional |
| 6 | Spray interplay | [stage-6-spray-interplay.md](stage-6-spray-interplay.md) | Fully functional |
| 7 | Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

## Severity counts

Critical 0; High 0; Medium 1; Low 1. Total open findings: 2.

## Top open issues

- **M-61-1 (Medium):** `fieldPestSuppression` calls `cropRelevantBeneficialSuppression` without active-pest narrowing, so a release can claim suppression for a guild with no active pressure.
- **L-61-2 (Low):** greenhouse `beneficialReleases` counter is capped but undated; no decay or year reset.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
