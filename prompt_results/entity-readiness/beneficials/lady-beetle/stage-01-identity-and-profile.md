# Stage 1 — Identity and profile (`lady_beetle`)

**Stage verdict:** pass with documented guardrails. Evidence class for every row below: source-verified unless stated.

## Evidence matrix

| Claim | Source symbol | Evidence | Status |
| --- | --- | --- | --- |
| lady_beetle: efficacy 0.35, cost 1800c/acre, 30 days, target soybean_aphid | beneficials.ts#BENEFICIAL_PROFILES | source-verified | pass |
| MAX_BENEFICIAL_RELEASES_PER_FIELD = 6 | beneficials.ts#MAX_BENEFICIAL_RELEASES_PER_FIELD | source-verified | pass |
| MIN_SUPPRESSION = 0.4 (not exported) | beneficials.ts line 66 | source-verified | gap |
| scouting exposes profile via activeBeneficialReleaseView | observe-alerts.ts line 2079 | source-verified | pass |

## Complete trace

- **Profile:** `BENEFICIAL_PROFILES.lady_beetle` = efficacy 0.35, target `soybean_aphid`, 1800c per acre, 30-day persistence. [source-verified]
- **Cap and floor:** `MAX_BENEFICIAL_RELEASES_PER_FIELD = 6`; `MIN_SUPPRESSION = 0.4` is a private const (finding B-F3). [source-verified]
- **Observation:** `activeBeneficialReleaseView` is called by `observe-alerts.ts` so scouting discloses the profile-derived view. [source-verified]

## Evidence accounting

- Source-verified: direct reads of current `src/farmbench/engine/beneficials.ts`, `agronomy.ts`, `observe-alerts.ts`, `tools/registry/field-work.ts`, `tick.ts`, `state/invariants.ts` and `lat.md/precision-agronomy.md`.
- Runtime-probed: none (no dispatcher probe authorized).
- Committed-artifact: `CHANGELOG.md` biological-control remediation entry is dated context only.
- Historical: stale "suppression is read-only / live path dead" claim retained in `verification.md` as resolved.
