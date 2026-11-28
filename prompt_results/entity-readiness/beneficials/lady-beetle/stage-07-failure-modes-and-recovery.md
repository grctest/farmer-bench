# Stage 7 — Failure modes and recovery (`lady_beetle`)

**Stage verdict:** pass with documented guardrails. Evidence class for every row below: source-verified unless stated.

## Evidence matrix

| Claim | Source symbol | Evidence | Status |
| --- | --- | --- | --- |
| cap / funds / inventory / target / duplicate rejections | beneficials.ts#releaseBeneficials | source-verified | pass |
| rejections return original state | beneficials.ts#releaseBeneficials early returns | source-verified | pass |

## Complete trace

- **Rejections:** `UNKNOWN_FIELD`, `UNKNOWN_PRODUCT`, `INCOMPATIBLE_BENEFICIAL`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_INVENTORY`, `INSUFFICIENT_FUNDS`; each returns the input state unchanged before any ledger/inventory mutation. [source-verified]
- **Duplicate:** a second active release of the same beneficial on the same field consumes another cap slot (not a duplicate-id error); ids come from `uniqueBeneficialReleaseId` across all fields. [source-verified]

## Evidence accounting

- Source-verified: direct reads of current `src/farmbench/engine/beneficials.ts`, `agronomy.ts`, `observe-alerts.ts`, `tools/registry/field-work.ts`, `tick.ts`, `state/invariants.ts` and `lat.md/precision-agronomy.md`.
- Runtime-probed: none (no dispatcher probe authorized).
- Committed-artifact: `CHANGELOG.md` biological-control remediation entry is dated context only.
- Historical: stale "suppression is read-only / live path dead" claim retained in `verification.md` as resolved.
