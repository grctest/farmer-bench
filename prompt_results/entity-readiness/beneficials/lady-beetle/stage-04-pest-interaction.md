# Stage 4 — Pest interaction (`lady_beetle`)

**Stage verdict:** pass with documented guardrails. Evidence class for every row below: source-verified unless stated.

## Evidence matrix

| Claim | Source symbol | Evidence | Status |
| --- | --- | --- | --- |
| live release reduces fieldPestQuality via suppression | agronomy.ts#fieldPestQuality | source-verified | pass |
| second field with no release is the control | field-scoped beneficials | source-verified | pass |
| no runtime harvest probe | n/a | not re-probed | not re-probed |

## Complete trace

- **Effect:** a live release against soybean_aphid multiplies pest damage by 0.65 via `fieldPestQuality`, improving the quality term that harvest settlement consumes. [source-verified]
- **Control:** a second field with no release has factor 1; comparison is structural (no runtime run probed). [source-verified]
- **Target gate:** `beneficialTargetsCrop` refuses a release whose target guild is not published for the crop before any ledger write. [source-verified]

## Evidence accounting

- Source-verified: direct reads of current `src/farmbench/engine/beneficials.ts`, `agronomy.ts`, `observe-alerts.ts`, `tools/registry/field-work.ts`, `tick.ts`, `state/invariants.ts` and `lat.md/precision-agronomy.md`.
- Runtime-probed: none (no dispatcher probe authorized).
- Committed-artifact: `CHANGELOG.md` biological-control remediation entry is dated context only.
- Historical: stale "suppression is read-only / live path dead" claim retained in `verification.md` as resolved.
