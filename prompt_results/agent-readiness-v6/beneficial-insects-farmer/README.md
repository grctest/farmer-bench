# Beneficial-insects farmer — agent readiness v6 (current-source re-audit)

Re-audited 2026-11-29 against current `src/` and `lat.md/`. Every claimed gap was re-derived from source; no source, test, config, prompt, golden artifact or `lat.md/` file was modified.

**Overall verdict: Partially functional.** Technical support is partial (1 Medium, 1 Low); economic viability is not verifiable from source.

## Recorded persona context (intent, not executed)

Seed 1 (prompt example), ruleset `standard` (`CANONICAL_OPENING_ID`), canonical opening with `field_work`/greenhouse seams, 365-day horizon (`DAYS_PER_CROP_YEAR`). No fixed-seed dispatcher probe was authorized, so runtime behavior is **not re-probed**. The committed scripted-year baseline (`README.md:3`, `docs/reference/scripted-year-baseline.json`) is dated **committed-artifact** evidence, not this persona's realized margin.

## Technical support (source-verified)

`release_beneficials` and `manage_greenhouse action=beneficials` are single provider-visible registrations reaching real handlers that post cash, consume optional persisted lots, append bounded year-aware release records and increment a capped greenhouse counter. Static profiles are published in `buildObservation` (`observe.ts:300`) and active releases in the field projection (`observe-alerts.ts:2079`) from the same authority settlement consumes. Crop-aware suppression uses strongest efficacy over crop-relevant guilds and returns exactly 1 when none; inactive releases are filtered before the cap check (`beneficials.ts:139`) and ids are unique. Two gaps remain: settlement calls `fieldPestSuppression` without the optional `activePestIds` narrowing (`agronomy.ts:451`), and the greenhouse `beneficialReleases` counter is a bare bounded integer with no date, decay or year reset (`greenhouse-climate.ts:454-470`).

## Economic viability (not verifiable from source)

No fixed-seed 365-day persona run was executed. Release spend, avoided spray costs, yield, sale gates, cash and NAV were traced but not measured. Technical support and profitability are reported separately; neither reference profitability nor one seed establishes persona profitability.

## Stage documents

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 | Profiles | [stage-2-profiles.md](stage-2-profiles.md) | Fully functional |
| 3 | Release | [stage-3-release.md](stage-3-release.md) | Fully functional |
| 4 | Suppression | [stage-4-suppression.md](stage-4-suppression.md) | Partially functional |
| 5 | Neutrality | [stage-5-neutrality.md](stage-5-neutrality.md) | Partially functional |
| 6 | Spray interplay | [stage-6-spray-interplay.md](stage-6-spray-interplay.md) | Fully functional |
| 7 | Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

## Severity counts

Critical 0; High 0; Medium 1; Low 1. Total open findings: 2.

## Top open issues

- **M-61-1 (Medium):** settlement `fieldPestSuppression` does not pass `activePestIds`, so a release can report suppression for a guild with no active pressure.
- **L-61-2 (Low):** greenhouse `beneficialReleases` is capped but undated; no decay or year reset.

## Now-fixed items (verified closed in current source)

- **H-61-1 (catalog-wide minimum):** `cropRelevantBeneficialSuppression` narrows to crop-relevant guilds and returns exactly 1 when none (`beneficials.ts:320-342`).
- **M-61-2 (no profile discovery):** `buildObservation` publishes `BENEFICIAL_PROFILES` (`observe.ts:300`); active releases appear in the field projection (`observe-alerts.ts:2079`).
- **M-61-3 (expired releases exhausting cap):** `releaseBeneficials` filters `isActiveBeneficialRelease` before the cap check (`beneficials.ts:139`).

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-audited against current `src/farmbench` (post-remediation working tree); earlier dates/commit metadata above are **historical** and prior status was never inherited.

**Core gaps (current):** Open findings: Low 1. Resolved since prior audit: M-61-1.

Runtime behavior was not re-probed; economic viability is not verifiable from source alone. Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`.
