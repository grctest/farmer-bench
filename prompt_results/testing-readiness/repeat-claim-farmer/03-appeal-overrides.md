# Path 3 - Appeal overrides

Claim under test: `insuranceAppealDecision` must ignore caller amount and date
keys (`lat.md/information-programs.md#Insurance`).

## Source evidence (source-verified)

- `insuranceAppealDecision` (`src/farmbench/engine/insurance-engine.ts:798`)
  is a pure evaluator of `{deniedCents, denied, lossDay, appealDay,
  evidenceComplete, windowDays?, denialDay?}`; it returns `not_denied`, `late`,
  `insufficient_evidence` or `accepted` with `paidCents = round(deniedCents)`.
- The `appeal_insurance_denial` tool (`src/farmbench/tools/registry/insurance.ts:944`)
  never passes caller amounts or dates. It resolves the policy, narrows a
  caller `claimId` to a persisted denial for that policy and year (otherwise
  reports `ignoredArgs: ['claimId']` and uses the authoritative denial), and
  feeds the recorded `deniedCents`, `lossDay`, `denialDay` and derived evidence
  into the decision. `already_appealed` is detected from notices.
- An accepted appeal pays only the recorded denied indemnity, inside the
  60-day window.

## Observed state changes

On acceptance: cash/other-income posting for the recorded amount plus an
appeal marker notice; otherwise none.

## Rejection codes

`UNKNOWN_POLICY`, `APPEAL_DENIED` with reason `no_denial`, `already_appealed`,
`late`, `insufficient_evidence`.

## Score effect

At most the previously denied indemnity is restored; nothing new is minted.

## Verdict

PASS (source-verified). The pure engine helper accepts values by signature, but
the only live caller derives them from state.
