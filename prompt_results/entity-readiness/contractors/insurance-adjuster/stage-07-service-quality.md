# Stage 7 - Service quality and gates

Verdict: **Functional.** All four appeal outcomes are reachable and distinct, evidence changes the outcome, and the seven prevented-planting event ids are gated on real active events.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Four appeal outcomes defined | `insurance-engine.ts#InsuranceAppealReason:520-525` |
| `not_denied` | `insuranceAppealDecision:846-854` |
| `late` | `:855-863` (`appealDay > lossDay + window`) | source-verified |
| `insufficient_evidence` | `:864-872` (`evidenceComplete` false) | source-verified |
| `accepted` | `:873-880` (pays denied cents) | source-verified |
| Evidence is state-derived, not caller-supplied | `registry/insurance.ts:1021-1025` (`claimDocumentsFiledForCrop`); caller evidence args echoed as ignored (`:1034-1043`) | source-verified |
| Seven prevented-planting event ids | `insurance-engine.ts#PREVENTED_PLANTING_EVENT_IDS:97-105` | source-verified |
| Event must be active this year at the current tick | `registry/insurance.ts:713-721` | source-verified |
| Event ids exist in the event catalog | `src/farmbench/catalog/data/events/events.json` (`heat_wave`, `cold_snap`, `winter_storm`, ...) | source-verified |
| Final-planting and Dec-10 gates | `registry/insurance.ts:734-764` | source-verified |
| Policy must have been in force at event start | `registry/insurance.ts:765-781` | source-verified |
| Only catalog profiles are insurable | `registry/insurance.ts:298-305`, `:709-711` | source-verified |

## Trace

Denial notice -> `appeal_insurance_denial` -> `findInsuranceClaimDenial` (authoritative denial from state) -> `insuranceAppealDecision(deniedCents, lossDay, appealDay, evidenceComplete)` -> accepted posts other-income indemnity once; otherwise `APPEAL_DENIED` with the reason.

## Notes

- A caller `claimId` can only narrow to a persisted denial, never mint one (`registry/insurance.ts:970-986`).
- The prevented-planting gate rejects non-events with `UNLINKED_EVENT` and publishes the allowed set.
