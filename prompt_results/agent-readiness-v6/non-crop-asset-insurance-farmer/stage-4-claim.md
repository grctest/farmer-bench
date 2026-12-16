# Stage 4 - Claim

Verdict: **Fully functional**.

Goal: `claimNoticeMet` and `coinsurancePayoutCents` compute one payout with underinsurance applied.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Tool | `claim_non_crop_loss` (`src/farmbench/tools/registry/insurance.ts:1442`) | source-verified |
| Notice clock | `claimNoticeMet(lossAbsoluteDay, reportedAbsoluteDay, CLAIM_NOTICE_DAYS)` (`src/farmbench/engine/non-crop-insurance.ts:101`; `CLAIM_NOTICE_DAYS` 30 at `:98`), called at `insurance.ts:164` and in the claim branch | source-verified |
| Payout | `claimPayoutCents` (`:118`) = deductible then `coinsurancePayoutCents` (`:32`) with `COINSURANCE_REQUIRED_PCT` 0.8 (`:58`) and `coinsurancePenaltyFactor` (`:65`) | source-verified |
| Loss input | engine-derived loss (`deriveNonCropLossCents`), caller `lossCents` clamped as a hint | source-verified |
| Once-only | `nonCropSettledClaimKey` (`:374`) + `isNonCropClaimSettled` (`:388`) -> `ALREADY_FILED` (`insurance.ts:1547+`) | source-verified |
| Late notice | `noticeMet` false -> payout 0 and `CLAIM_DENIED` with notice days (fails closed) | source-verified |
| Premium Night | `settleDueNonCropPremiums` (`:762`) called from `src/farmbench/engine/finance/lending-night.ts:114` | source-verified |
| Invariants | `src/farmbench/engine/state/invariants-insurance.ts:112` rejects a paid claim without notice flags | source-verified |

## Gate results

- Exposed/reachable/executed: pass - one claim record with a settled key.
- Effective: pass - payout applies deductible and coinsurance from persisted sums insured.
- Observable: pass - denial publishes notice status and days.
- Settled/durable: pass - once-key in `programsState.funds`, checked before any payout.
- Repeatable: pass - a second claim on the same loss returns `ALREADY_FILED`.

No findings at this stage.
