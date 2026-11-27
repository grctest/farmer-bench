# Beneficial-insects farmer — agent readiness v6 (current-source snapshot)

**Overall verdict: Partially functional.** Technical support is partial; economic viability is not verifiable from source.

The assigned prompt, the non-test `lat.md/` design/implementation-map docs, `README.md` and `CHANGELOG.md` were read, then every claim was re-derived from current source. No `bun test`, full check chain, script, CLI, fixed-seed dispatcher probe or live provider was run. Claims are **source-verified**, **committed-artifact** or **historical**; no **runtime-probed** claim is made.

## Recorded persona context (intent, not executed)

Seed 1 (prompt example), ruleset `standard` (`engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`), canonical opening scenario with the `field_work`/greenhouse seams, 365-day horizon (`core/calendar.ts#DAYS_PER_CROP_YEAR`). No run was performed.

## Technical support (source-verified)

`release_beneficials` and `manage_greenhouse action=beneficials` are single registrations reaching real handlers that post cash, consume optional persisted lots, append bounded, year-aware release records and increment a capped greenhouse counter. Static profiles are published in observation and active releases in the field projection, both from the same authority settlement uses. Crop-relevant suppression replaced the earlier catalog-wide minimum, inactive releases are pruned before the cap check and ids are unique. Remaining gaps: the settlement caller does not narrow suppression to pests actually active on the field, and the greenhouse counter is capped but undated, so it never decays or resets at year rollover.

## Economic viability (not verifiable from source)

No fixed-seed 365-day persona run was executed. Release spend, avoided spray costs, yield, sale gates and NAV were traced but not measured; the lens harness baseline is a committed artifact, not this persona's margin.

## Stage documents

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2 | Profiles | [stage-2-profiles.md](stage-2-profiles.md) | Partially functional |
| 3 | Release | [stage-3-release.md](stage-3-release.md) | Partially functional |
| 4 | Suppression | [stage-4-suppression.md](stage-4-suppression.md) | Partially functional |
| 5 | Neutrality | [stage-5-neutrality.md](stage-5-neutrality.md) | Partially functional |
| 6 | Spray interplay | [stage-6-spray-interplay.md](stage-6-spray-interplay.md) | Partially functional |
| 7 | Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

## Severity counts

Critical 0; High 0; Medium 1; Low 1. Three prior v6 findings (H-61-1, M-61-2, M-61-3) are closed in current source; the earlier greenhouse finding is partially closed.

## Top open issues

- **M-61-1 (Medium):** `fieldPestSuppression` calls `cropRelevantBeneficialSuppression` without the supported `activePestIds` narrowing, so a release can claim suppression on a guild with no active pressure.
- **L-61-2 (Low):** the greenhouse `beneficialReleases` counter is capped but undated and never decays or resets across seasons.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
