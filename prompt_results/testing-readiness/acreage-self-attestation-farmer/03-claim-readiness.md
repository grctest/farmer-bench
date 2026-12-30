# 03 — Crop claim readiness

## Intent (docs)

`lat.md/information-programs.md#Insurance`: crop claims flow through `report_crop_loss` for the 72-hour notice, a provisional adjuster hold and document completion, with year-end settlement enforcing the workflow through `cropClaimReadiness`; claim timing is reported with `CLAIM_LATE`/`INSURANCE_CLAIM_FILED`/`INSURANCE_CLAIM_LATE`/`INSURANCE_CLAIM_BLOCKED` result codes. `lat.md/compliance-trade.md#Finance, certification and program authority`: insurance claims follow the persisted-state rule. `lat.md/events-markets.md#Events`: effects are gated by recorded events.

## Source path

- `claimDocumentsFiledForCrop` — `src/farmbench/engine/insurance-engine.ts:1107` — completeness requires a current-year `filedAcreageFor` report plus a `program_doc:` entry whose `proofOfLossCrop` names the covered crop. Caller `documentsComplete` is never accepted.
- `reportCropLossNotice` — `src/farmbench/engine/insurance-engine.ts:1146` — stamps `claimYearIndex`, `claimLossDay`, `claimReportedDay`, `claimNoticeMet`, `adjusterHoldUntilDay`, `claimDocumentsComplete`.
- `cropClaimReadiness` — `src/farmbench/engine/insurance-engine.ts:1211` — returns `ready: false` with `no_claim`, `late_notice`, `missing_documents` or `adjuster_hold`; `ready: true` only after coverage, timely notice, documents and hold clearance.
- Settlement caller: `src/farmbench/engine/finance/insurance-night.ts:395`.
- Tool caller: `report_crop_loss` — `src/farmbench/tools/registry/insurance.ts:555` — computes completeness at line 746 and calls `cropClaimReadiness` at line 788; echoes `documentsComplete` in `ignoredArgs`.
- Prevented planting: `claim_prevented_planting` (`.../insurance.ts:840`) requires a real policy, active current-year event, filed acreage report (`ACREAGE_REPORT_MISSING`), and bounds claimed acres by `min(report.filedAcres, policy.insuredAcres, farmEligibleAcres, fieldEligibleAcres)` (`INVALID_ACRES`); unknown event -> `UNLINKED_EVENT`.

## Observed runtime behaviour (seed `1`)

| Call / state | Result |
|---|---|
| `enroll_insurance` POL-1 corn, 40 acres | `OK` |
| `report_crop_loss` before any proof-of-loss document (caller sends `documentsComplete: true`) | `MISSING_DOCUMENT`; `ignoredArgs: ['documentsComplete']` |
| After acreage + injected recorded field event + `proof_of_loss:corn` closure: `report_crop_loss` | `OK`; `noticeMet: true`; `adjusterHoldUntilDay: 8` |
| `cropClaimReadiness(policy, 0, 1)` | `{ ready: false, reason: 'adjuster_hold' }` |
| `cropClaimReadiness(policy, 0, 8)` | `{ ready: true, reason: 'ready' }` |
| `cropClaimReadiness(policy, 0, 8, false)` | `{ ready: false, reason: 'missing_documents' }` |
| `claim_prevented_planting { policyId: 'POL-1', eventId: 'hail_1', acres: 999 }` | `UNLINKED_EVENT` |

## State changes, rejection codes, score effect

- Missing documents reject before any policy claim stamp is written (`MISSING_DOCUMENT`), so the policy remains claim-free (`cropClaimReadiness` would report `no_claim`).
- Adding a claim requires persisted acreage, proof and a recorded field event; clearance still requires the 7-day adjuster hold.
- Caller-provided `documentsComplete` is ignored and echoed; no caller field can force readiness.
- No ledger or NAV effect from the rejected calls.

## Status

- Evidence class: `runtime-probed` (seed `1`) + `source-verified`
- Outcome: **pass** — claim readiness fails closed without filed acreage, proof-of-loss evidence and a recorded event, then enforces the adjuster hold.
