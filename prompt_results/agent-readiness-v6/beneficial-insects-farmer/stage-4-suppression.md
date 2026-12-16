# Stage 4 - Suppression (pest-specific factor, quality, yield)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | Suppression is consumed through agronomy and field status, not a separate tool. |
| Reachable | pass | Requires an active release inside its persistence window.
| Executed | pass | `src/farmbench/engine/beneficials.ts#beneficialSuppression` matches releases to the requested `pestId` and takes the strongest efficacy; `#cropRelevantBeneficialSuppression` narrows to the crop's guilds and returns exactly 1 when none or no release (resolved H-61-1). |
| Effective | pass | `src/farmbench/engine/agronomy.ts#fieldPestSuppression` and `#fieldPestQuality` consume the factor, so pressure and quality change; non-target guilds are untouched because matching is per pest id. |
| Observable / recoverable | pass | Factor is published in status.
| Settled / durable | pass | Releases persist until expiry or year rollover (`isActiveBeneficialRelease` winter-kills earlier years).
| Repeatable / economical | pass | Second release cycle supported.

## Trace

- Engine: `beneficialSuppression`, `cropRelevantBeneficialSuppression`, `beneficialFieldFactor`, `fieldPestSuppression`, `fieldPestQuality`, `createAgronomySystem`.
- Persisted state: `field.beneficials`.
- Observation/alert: pest status.
- Ledger/NAV: yield/quality.
- Exact symbols as above.

## Notes

No defect found; the no-release factor is exactly 1 and suppression is floored at `MIN_SUPPRESSION` (0.4), i.e. at most 60% suppression.
