# Stage 6 — Observation and alerts (`lady_beetle`)

**Stage verdict:** pass with documented guardrails. Evidence class for every row below: source-verified unless stated.

## Evidence matrix

| Claim | Source symbol | Evidence | Status |
| --- | --- | --- | --- |
| active releases disclosed with days remaining and suppression | activeBeneficialReleaseView / observe-alerts.ts:2079 | source-verified | pass |
| scouting shows suppression via beneficialFieldFactor | field-work.ts#scout_field (line 463) | source-verified | pass |

## Complete trace

- **Disclosure:** `activeBeneficialReleaseView` returns id, targets, days remaining, suppression and the `release_beneficials` enabling tool; it is published by `observe-alerts.ts`. [source-verified]
- **Scouting:** `scout_field` computes a `fieldPestQuality` preview with `beneficialFieldFactor` for the active pest profile. [source-verified]
- **No hidden release:** an inactive release is filtered out of both views. [source-verified]

## Evidence accounting

- Source-verified: direct reads of current `src/farmbench/engine/beneficials.ts`, `agronomy.ts`, `observe-alerts.ts`, `tools/registry/field-work.ts`, `tick.ts`, `state/invariants.ts` and `lat.md/precision-agronomy.md`.
- Runtime-probed: none (no dispatcher probe authorized).
- Committed-artifact: `CHANGELOG.md` biological-control remediation entry is dated context only.
- Historical: stale "suppression is read-only / live path dead" claim retained in `verification.md` as resolved.
