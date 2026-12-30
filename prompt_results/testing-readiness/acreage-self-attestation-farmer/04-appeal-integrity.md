# 04 — Appeal integrity

## Intent (docs)

`lat.md/information-programs.md#Insurance`: a denied crop claim can be appealed through `insuranceAppealDecision` with a 60-day evidence window and outcomes `not_denied`, `late`, `insufficient_evidence` and `accepted`; `appeal_insurance_denial` resolves a recorded denial notice and ignores caller amount/date/evidence overrides. `lat.md/tool-domains.md#Argument normalization`: caller keys are normalized/ignored at the invoke boundary rather than becoming authority. `lat.md/scoring.md#Rankability and validity gates`: V6/V9 gates keep settlement inputs persisted-state derived.

## Source path

- `insuranceAppealDecision` — `src/farmbench/engine/insurance-engine.ts:861` — pure decision over engine-supplied `denied`, `deniedCents`, `lossDay`, `appealDay`, `evidenceComplete`; returns `overturned: false` for all three failure reasons, and `paidCents: Math.round(deniedCents)` only when accepted and in window (`lossDay + windowDays`).
- `appeal_insurance_denial` — `src/farmbench/tools/registry/insurance.ts:1157` — locates an authoritative persisted denial (`findInsuranceClaimDenial`, line 1176); a caller `claimId` may only narrow to an existing denial and cannot mint one. The decision block at line 1223 feeds:
  - `deniedCents: denial.deniedCents` (persisted notice),
  - `evidenceComplete: claimDocumentsFiledForCrop(state, denial.yearIndex, crop)` (persisted state, not caller),
  - `appealDay` from the engine clock,
  - window anchored to the authoritative denial day (`denial.yearIndex * 365 + denial.day`).
- Caller overrides `deniedCents`, `denied`, `lossDay`, `appealDay`, `evidenceComplete`, `yearIndex`, `windowDays`, `claimId` are echoed in `ignoredArgs` (lines 1249-1257).
- A payment posts `other_income` only when `decision.overturned === true`; otherwise the tool returns `APPEAL_DENIED` with no ledger change.
- `validateToolArgs` rejects unknown forged keys (`additionalProperties: false`), so an undeclared override cannot reach the handler; declared legacy keys are still ignored by the handler.

## Observed runtime behaviour (seed `1`)

| Call / input | Result |
|---|---|
| `appeal_insurance_denial` with forged `deniedCents: 99999999`, `denied: true`, `evidenceComplete: true` and no recorded denial | `APPEAL_DENIED` (`no_denial`); `other_income` Δ0 |
| Same call when policy does not exist | `UNKNOWN_POLICY`; no ledger change |
| `insuranceAppealDecision` not denied | `{ overturned: false, reason: 'not_denied' }` |
| `insuranceAppealDecision` late (`appealDay 200` vs deadline `160`) | `{ overturned: false, reason: 'late' }` |
| `insuranceAppealDecision` missing evidence | `{ overturned: false, reason: 'insufficient_evidence' }` |
| `insuranceAppealDecision` valid | `{ overturned: true, paidCents: 1000, reason: 'accepted' }` |

## State changes, rejection codes, score effect

- Rejection codes: `APPEAL_DENIED`, `UNKNOWN_POLICY`.
- No denial record -> no appeal payment; caller values never set `deniedCents` or `evidenceComplete`.
- The acreage/document gate is not re-opened by the appeal: evidence completeness is computed from `claimDocumentsFiledForCrop` against the denial's year and the policy's crop, and the paid amount comes from the persisted denial.
- Ledger/NAV effect of all rejected appeals: 0; no `INSURANCE_APPEAL_GRANTED` notice was written.
- Note: if a denial notice does not exist, the appeal path cannot reach the `accepted` branch; denials are only produced by the Night settlement after the acreage, document and readiness gates pass.

## Status

- Evidence class: `runtime-probed` (seed `1`) + `source-verified`
- Outcome: **pass** — caller values cannot override the acreage or document gate or mint an appeal payment.
