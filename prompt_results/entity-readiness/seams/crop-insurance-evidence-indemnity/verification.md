# Verification - crop-insurance evidence/indemnity

## Fixed setup

- Seed 42, current ruleset, opening scenario "standard diversified farm",
  horizon 365 days.
- Runtime behaviour: **not re-probed**. No public-dispatcher probe was run.

## Verified in source

- `insurance-engine.ts#cropClaimReadiness` (:864), `#claimDocumentsFiledForCrop`
  (:780), `#indemnityCents` (:254), `#indemnityCentsFromPolicy` (:264),
  `#settleDuePreventedPlanting` (:447), `#preventedPlantingClaimKey` (:438),
  `#preventedPlantingPaidKey` (:425), `#aphYieldFromHistory` (:317).
- `finance/insurance-night.ts#insuranceSettlementNight` (:131) - day-365 gate,
  fraud audit, coverage-void gate, readiness gate, single balanced posting,
  `settledYear`/`settledCents` stamps.
- `finance/lending-night.ts:126` calls `settleDuePreventedPlanting` in the
  settlement sweep.
- `tools/registry/insurance.ts` - `report_crop_loss` (:334), `claim_prevented_planting`
  (:596), + `MISSING_DOCUMENT` refusal (:512).
- `engine/state/invariants-insurance.ts:116-127` - paid-without-covered-claim check.

## Could not verify

- Whether a real seed-42 run reaches a state where both a PP payment and a
  crop-loss indemnity are payable (CIE-04 is a source-level structural gap, not
  a demonstrated payout on that seed).
- Any NAV delta or year-boundary behaviour at runtime (no probe).
- SM-03 NAV-delta mismatch caveat: not reproducible from source alone; no
  evidence of a mismatch in the insurance paths read.

## Queries used (rg patterns)

- `export function (cropClaimReadiness|claimDocumentsFiledForCrop|indemnityCents|...|aphYieldFromHistory)`
- `indemnityCentsFromPolicy|settleDuePreventedPlanting|indemnityCents\(`
- `cropClaimReadiness`, `claimDocumentsFiledForCrop`, `reportCropLossNotice`
- `insurance|margin|collateral|futures` in `state/invariants.ts`

## Evidence-class summary

- source-verified: all stage facts and all four findings.
- committed-artifact: none.
- runtime-probed: none.
- historical: the prompt's "resolved" notes for CIE-01/02/03 were treated as
  historical; the current source was re-read and agrees that evidence gates
  payment and that the payout is policy-derived.
