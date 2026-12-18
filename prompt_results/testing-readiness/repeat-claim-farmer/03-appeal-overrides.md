# Appeal overrides - caller amount/date keys are ignored

## Intent (lat.md)

`lat.md/information-programs.md#Insurance`: `appeal_insurance_denial` "resolves a
recorded denial notice and ignores caller amount/date/evidence overrides"; an
accepted appeal pays the denied amount inside a 60-day window from the loss day.

## Source

- `src/farmbench/engine/insurance-engine.ts#insuranceAppealDecision` (803-853):
  a pure evaluator over `deniedCents`, `denied`, `lossDay`, `appealDay`,
  `evidenceComplete`, optional `windowDays`/`denialDay`; outcomes
  `not_denied`, `late`, `insufficient_evidence`, `accepted`.
- `src/farmbench/tools/registry/insurance.ts#appeal_insurance_denial` invoke
  (950-1039): the denial is resolved from state (`findInsuranceClaimDenial`);
  a caller `claimId` can only narrow to an already persisted denial; amounts,
  days, evidence, year and window are listed in `ignoredArgs` (1030-1039).
- `src/farmbench/engine/insurance-engine.ts#findInsuranceClaimDenial` (941-969)
  requires `denial.yearIndex === input.yearIndex`, defaulting to the current
  clock year.
- Denials are only written by `src/farmbench/engine/finance/insurance-night.ts#claimDenialNotice`
  (35-59) from the day-365 settlement (336, 371).

## Observed

Runtime probe of `insuranceAppealDecision`:

- not denied -> `not_denied`, 0 paid;
- appeal day 200 for loss 100 -> `late` (deadline 160);
- incomplete evidence -> `insufficient_evidence`;
- in window + evidence -> `accepted`, paying exactly `deniedCents`;
- passing `windowDays: 365` flips a late appeal to accepted, showing the
  evaluator trusts its own parameter.

Tool-level override ignoring is source-verified; the play probe only exercised
the pure evaluator (no policy/denial setup).

## Findings

**F1 (Medium).** The appeal lifecycle is unreachable for the denials the engine
actually records. A denial is written at day-365 Night; the next interactive
phase is year+1 day 1, but `findInsuranceClaimDenial` only searches the current
year. Even without rollover, the 60-day window starts at the loss day while the
denial only exists at day 365, so a loss before day 305 is already outside it.
Result: `appeal_insurance_denial` always answers `no_denial` for an
engine-recorded denial, and the promised remedy never runs.

**F3 (Low).** `insuranceAppealDecision` is exported on the engine surface as a
pure evaluator that trusts `deniedCents`, `lossDay`, `appealDay`,
`evidenceComplete` and `windowDays`. The one live caller derives all of them
from persisted state, but a future caller could reintroduce caller authority.

## Verdict

Override ignoring at the tool holds. The appeal path is functionally dead
(F1); the helper's trusted inputs are a design hazard (F3).
