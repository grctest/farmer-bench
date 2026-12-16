# Stage 5 - Neutrality (no release, expired, winter, no greenhouse)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | Same tools; absence is the default state.
| Reachable | pass | Standard opening has no beneficial seam.
| Executed | pass | With no releases `cropRelevantBeneficialSuppression` returns 1 and `beneficialFieldFactor` returns 1; expired or prior-year releases are filtered by `isActiveBeneficialRelease`.
| Effective | pass | Standard-run pest pressure is unchanged (module header contract).
| Observable / recoverable | pass | Status shows no releases.
| Settled / durable | pass | Year rollover winter-kills records without mutating anything else.
| Repeatable / economical | pass | Deterministic.

## Trace

- Engine: `isActiveBeneficialRelease`, `cropRelevantBeneficialSuppression`, `beneficialFieldFactor`.
- Persisted state: none when the seam is absent.
- Ledger/NAV: none.

## Notes

No defect found.
