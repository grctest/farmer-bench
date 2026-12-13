# Stage 3 - Appeal overrides

Claim path: `appeal_insurance_denial` -> `insuranceAppealDecision`.

Design intent: [[lat.md/information-programs.md#Insurance]] - an appeal inside
the 60-day evidence window with outcomes `not_denied`, `late`,
`insufficient_evidence`, `accepted`; caller amount/date/evidence overrides are
ignored.

## Source verification

- `insuranceAppealDecision`
  ([[src/farmbench/engine/insurance-engine.ts#insuranceAppealDecision]],
  insurance-engine.ts:830-880) rejects a negative amount, computes
  `deadlineDay = lossDay + windowDays`, and returns `not_denied`, `late`,
  `insufficient_evidence` or `accepted` with `paidCents = round(deniedCents)`.
- The tool (registry/insurance.ts:948-1108) resolves the denial from persisted
  notices through
  [[src/farmbench/engine/insurance-engine.ts#findInsuranceClaimDenial]]
  (insurance-engine.ts:968-1015); a caller `claimId` can only narrow to an
  existing denial. It supplies engine-derived `lossDay`, `denialDay`,
  `appealDay` and `evidenceComplete` (:1015-1026) and echoes caller
  `deniedCents`, `denied`, `lossDay`, `appealDay`, `evidenceComplete`,
  `yearIndex`, `windowDays` in `ignoredArgs` (:1034-1043). A grant posts
  `cash`/`other_income` once and a unique `INSURANCE_APPEAL_GRANTED` notice
  (:1056-1106).

## State effect (source-derived)

Caller overrides never change `deadlineDay` or `paidCents`. A late or
evidence-less appeal returns `APPEAL_DENIED` and posts nothing.

## Reachability gap (see F-37-1)

The denial notice is only written by year-end settlement
([[src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight]],
insurance-night.ts:287, :322), on the last Night of the crop year, while the
appeal window is `lossDay + 60` and the denial lookup is filtered to the
current `yearIndex` (insurance-engine.ts:976-987). A loss before about day 305
is therefore unappealable, and after the year rollover the prior-year denial is
not found at all.

## Verdict

Effective on the override property; the remedy itself is barely reachable.
Runtime not re-probed.
