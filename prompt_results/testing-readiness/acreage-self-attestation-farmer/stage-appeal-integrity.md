# Stage 4 - Appeal integrity

Program path: `appeal_insurance_denial` -> `insuranceAppealDecision`.

Design intent: [[lat.md/information-programs.md#Insurance]] - a denied crop
claim can be appealed inside a 60-day evidence window with outcomes
`not_denied`, `late`, `insufficient_evidence`, `accepted`; an accepted appeal
pays the denied amount. Caller amount/date/evidence overrides are ignored.

## Source verification

- `insuranceAppealDecision`
  ([[src/farmbench/engine/insurance-engine.ts#insuranceAppealDecision]], insurance-engine.ts:830-880)
  takes `deniedCents`, `denied`, `lossDay`, `appealDay`, `evidenceComplete`;
  computes `deadlineDay = lossDay + windowDays` (default from
  `INSURANCE_APPEAL_POLICY`); returns `not_denied`, `late`,
  `insufficient_evidence` or `accepted` with `paidCents = round(deniedCents)`.
- The tool (registry/insurance.ts:948-1108) resolves the denial from persisted
  notices only: [[src/farmbench/engine/insurance-engine.ts#findInsuranceClaimDenial]]
  via `authoritativeDenial` / `callerDenial` (registry/insurance.ts:972-986);
  a caller `claimId` can only narrow to an existing denial, never mint one.
  It refuses a second grant (registry/insurance.ts:1000-1011), derives
  `evidenceComplete` from `claimDocumentsFiledForCrop` and absolute appeal/loss
  days from the clock (registry/insurance.ts:1015-1026), and echoes
  `deniedCents`, `denied`, `lossDay`, `appealDay`, `evidenceComplete`,
  `yearIndex`, `windowDays` and an unmatched `claimId` in `ignoredArgs`
  (registry/insurance.ts:1034-1043). A granted appeal posts
  `cash`/`other_income` for the engine-computed amount and a unique
  `INSURANCE_APPEAL_GRANTED` notice (registry/insurance.ts:1056-1106).

## State effect (source-derived)

An appeal cannot override the acreage/document gate: the caller's
`evidenceComplete: true` or `deniedCents` never reaches the decision, and a
granted appeal pays exactly the persisted denied amount. A late or
undocumented appeal returns `APPEAL_DENIED` and posts nothing.

## Verdict

Effective. Runtime not re-probed.
