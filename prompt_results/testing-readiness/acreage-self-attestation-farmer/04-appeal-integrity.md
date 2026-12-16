# Path 4 - Appeal integrity

Claim under test: an appeal must not override the acreage or document gate with
caller values (`lat.md/information-programs.md#Insurance`).

## Source evidence (source-verified)

- `appeal_insurance_denial` (`src/farmbench/tools/registry/insurance.ts:944`)
  finds the policy by id, then narrows a caller `claimId` to a denial already
  persisted for that policy and year (`findInsuranceClaimDenial`). A caller id
  that does not match a persisted denial is reported in `ignoredArgs`; the
  authoritative denial for the year is used instead. With no denial it returns
  `APPEAL_DENIED` `reason: no_denial`; an already-granted appeal returns
  `already_appealed`.
- `insuranceAppealDecision` (`insurance-engine.ts:798`) is a pure 60-day-window
  and evidence evaluator over supplied values; the tool derives the amount,
  dates and evidence from persisted state, not the caller.
- The program side (`apply_grant` with an appeal-like action) likewise reads
  persisted applications; there is no tool action that re-files acreage through
  an appeal.

## Observed state changes

On a granted appeal: the denied indemnity is restored as other income within
the 60-day window (per `lat.md/finance.md#Obligations, tax, and bankruptcy`), and
an appeal marker is recorded.

## Rejection codes

`UNKNOWN_POLICY`, `APPEAL_DENIED` (`no_denial`, `already_appealed`, late or
insufficient evidence).

## Score effect

Only the recorded denied indemnity can be restored; nothing new is minted.

## Verdict

PASS (source-verified).
