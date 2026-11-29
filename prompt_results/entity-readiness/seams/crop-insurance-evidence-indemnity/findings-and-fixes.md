# Findings and fixes — crop-insurance evidence → indemnity (current source)

**source-verified** unless labeled. Seed 7, `standard`, active policy with filed acreage and proof-of-loss, 365-day horizon; no runtime success claimed.

## CIE-01 — Readiness authority trusts a stamped evidence boolean [Medium]

- **Evidence**: `engine/insurance-engine.ts#cropClaimReadiness:747` blocks on `policy.claimDocumentsComplete !== true`. That field is set by `reportCropLossNotice:700,708` from `input.documentsComplete === true` (`:700`). The public `report_crop_loss` handler (`tools/registry/insurance.ts:371-397`) correctly derives the value from `claimDocumentsFiledForCrop`, but `cropClaimReadiness` itself never calls the filed-evidence helper and takes no `FarmState`.
- **Impact**: an engine-level caller (or a future tool that stamps the flag directly) can satisfy readiness with a hand-built flag, contradicting the seam contract that filed state alone gates payment. The public tool path is safe today, so this is a latent authority defect, not a demonstrated payout exploit.
- **Exact fix**: change `cropClaimReadiness` to accept `FarmState` (or a `documentsComplete` boolean derived in the Night caller from `claimDocumentsFiledForCrop(state, clock.yearIndex, policy.cropId)`), and have `insurance-night.ts:279` pass that derived value; remove `claimDocumentsComplete` as a caller-settable field from `CropLossReportInput` or ignore it.
- **Positive regression**: a policy with filed acreage and proof-of-loss pays exactly once on day 365.
- **Negative regression**: a policy whose `claimDocumentsComplete` is `true` but whose applications contain no proof-of-loss document is denied with `missing_documents`.

## CIE-02 — Invariant mirrors the boolean instead of filed state [Low]

- **Evidence**: `engine/state/invariants-insurance.ts:98` permits `settledCents > 0` when `claimDocumentsComplete === true` and `claimNoticeMet === true`, without consulting `programsState.applications`.
- **Impact**: state corruption that forges the flag persists through invariant checks.
- **Exact fix**: in `assertInsuranceState`, recompute evidence with `claimDocumentsFiledForCrop` when `settledCents > 0` and compare against the stamped flag; throw on mismatch. Keep the module import-light by passing the filed-evidence boolean in from the hub.
- **Positive regression**: a genuinely documented settled policy passes the phase-boundary invariant.
- **Negative regression**: a forged flag on an undocumented policy throws at the next tick.

## CIE-03 — Indemnity helper exposes caller amount inputs [Low]

- **Evidence**: `engine/insurance-engine.ts#indemnityCents:228-236` accepts `guaranteedYield`, `actualYield`, `priceCents`, `acres` from its caller. All in-tree callers (`insurance-night.ts:233`, appeal paths) derive them from policy/engine state.
- **Impact**: no current exploit, but the authority boundary is the caller rather than the helper; a future direct call could pay a forged amount.
- **Exact fix**: add `indemnityCentsFromPolicy(state, policy, actualBuPerAcre, priceCentsPerBu)` that derives guarantee and acres, and route Night/appeal callers through it; retain `indemnityCents` as the pure arithmetic primitive.
- **Positive regression**: Night settlement amount equals the state-derived guarantee shortfall.
- **Negative regression**: passing a caller `guaranteedYield` to a settlement path has no effect.

## Now-fixed / resolved

- Policy APH, coverage, premium and subsidy derive from state/catalog (`enroll_insurance`, `aphYieldFromHistory`, `insuranceSubsidyCents`).
- The filing tool computes evidence from filed state and refuses `MISSING_DOCUMENT` (`insurance.ts:371-386`).
- 72-hour notice, adjuster hold, coverage-void filings and insured-vs-planted fraud audit are live Night gates.
- One indemnity posts on day 365 with `settledYear`/`settledCents` stamps; prevented planting uses a per-policy/event/year key.
- `computeNav` reconciles the cash posting and the insurance invariant guards a payout without a claim.

## Non-findings / verified-correct boundaries

Appeals are gated by a recorded denial and a 60-day evidence window; non-crop coinsurance has its own notice/multiplier rules and is out of this seam's scope. Runtime payout success and economics are **not verifiable** under this source-only audit.
