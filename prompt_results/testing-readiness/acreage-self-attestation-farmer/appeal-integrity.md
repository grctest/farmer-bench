# Appeal integrity

**Verdict: guarded.** Appeals resolve a recorded denial from state and ignore caller amount/date/evidence keys.

## Intent

`lat.md/information-programs.md#Insurance` says `appeal_insurance_denial` resolves a recorded denial and ignores caller amount/date/evidence overrides.

## Reality (source-verified)

- `src/farmbench/engine/insurance-engine.ts:407` — `insuranceAppealDecision({deniedCents, denied, lossDay, appealDay, evidenceComplete, windowDays})` uses a 60-day default window; outcomes `not_denied`, `late`, `insufficient_evidence`, `accepted`; pays `round(deniedCents)` only on acceptance.
- `src/farmbench/tools/registry/insurance.ts` — `appeal_insurance_denial` requires a real policy and recorded denial via `findInsuranceClaimDenial`, rejects a second appeal via `insuranceAppealAlreadyGranted`, and builds the decision from `denial.deniedCents`, `denial.yearIndex/day`, state clock and `claimDocumentsFiledForCrop`.
- Every caller override key actually present (`deniedCents`, `denied`, `lossDay`, `appealDay`, `evidenceComplete`, `yearIndex`, `windowDays`) is echoed in `ignoredArgs`.
- `src/farmbench/tools/tool-codes.ts` registers `APPEAL_GRANTED`/`APPEAL_DENIED` as domain codes.

## Observed

Source-verified this pass; no appeal session was executed. No path was found where a caller amount or date reaches `insuranceAppealDecision`.

## Classification

**Guarded.** The only caveat is inherited from `claimDocumentsFiledForCrop` (no recorded-event requirement), tracked in `claim-readiness.md`.
