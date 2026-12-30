# Stage 07 — Failure modes and recovery

**Verdict: Partially functional (`source-verified`).**
All rejections are specific and non-destructive, and the premium gate resists forged values. The recovery path is undermined by PF-02 (reinstatement drops recorded evidence) and, for the primary field-record path, PF-01 blocks completion entirely.

## Failure matrix

| Failure | Trigger | Response code / shape | Non-destructive? | Recovery | Evidence |
|---|---|---|---|---|---|
| Unsupported certification id | `apply_certification` unknown id | `UNKNOWN_CERTIFICATION {certificationId}` | Yes (state unchanged) | Call `get_certifications` for the id | `source-verified` |
| Ineligible practice | No eligible-crop habitat / low-drift ticket / habitat record | `FIELD_PRACTICE_INELIGIBLE {certificationId, reason}` | Yes | Complete a 15 m buffer `spray_field` with stopRule + readBack, or file habitat work, then retry | `source-verified` |
| Ineligible crop | Selling corn/wheat while pollinator certified | Sale succeeds at base price; `premiumPct: 0`; no withheld reason (no active eligible claim) | Yes | Sell a covered crop; `availablePrograms[].eligibleCrops` lists them | `source-verified` |
| Insufficient cash | Fee 1,000 c/acre > `finance.cashCents` | `INSUFFICIENT_FUNDS {enablingTool:'borrow_operating_line', requiredCents}` | Yes | Borrow, then retry | `source-verified` |
| Duplicate enrolment | Re-applying while existing claim is not `expired` | `ALREADY_ENROLLED {certificationId, applicationId}` | Yes | Read `get_certifications` | `source-verified` |
| Bad evidence shape | `log_certification_record` without field/herd/kind/day/year | `VALIDATION_ERROR {reason: '...requires fieldId or herdId, kind, day and yearIndex evidence'}` | Yes | Provide field/herd + kind + day + yearIndex | `source-verified` |
| Uncorroborated field evidence | Completed work order not found with matching `dueDay`/`dueYearIndex` | `VALIDATION_ERROR {reason: 'evidence must reference completed field/herd work...'}` | Yes | **No crop-field recovery while PF-01 stands**; mixed farm can use a herd procedure | `source-verified` |
| Future-dated evidence | `day`/`yearIndex` in the future | `VALIDATION_ERROR` from corroboration | Yes | File on/after the work day | `source-verified` |
| Lapsed annual record | No evidence-bearing record for a certified year | Sale withholds premium (`premiumWithheldReason`, `recordsIncompleteApplicationIds`, `CERTIFICATION_PREMIUM_WITHHELD`); 15% annual Night audit may suspend | Yes | File a record (blocked by PF-01); after suspension call `reinstate_certification` | `source-verified` |
| Caller-forged premium | Extra `premiumPct`/`priceCentsPerUnit`/`certification` args on a sale | Unknown args ignored/echoed (`ignoredArgs`); no handler accepts a certification or premium argument | Yes | — | `source-verified` |
| Caller-forged record | Bare `log_certification_record` counter | `VALIDATION_ERROR` (CER-05) | Yes | File with corroborated evidence | `source-verified` |
| Duplicate payment | Repeating a sale or splitting volume | Dispatcher idempotency key on `callId`/content; cumulative `cert_premium_units` ledger capped at `acres * 200` units/acre/year | Yes | — | `source-verified` (mechanism reviewed, not runtime-probed) |
| Suspension recovery | `reinstate_certification` while suspended | Charges `fee_cents_per_acre * acres` (1,000 c/acre), restores certified status, returns `status`, fee | Yes — but **PF-02** drops `records` | Re-file records (now all prior years are missing) | `source-verified` |
| Reinstatement on non-suspended claim | `reinstate_certification` | `VALIDATION_ERROR {status, reason: 'application is not suspended'}` | Yes | — | `source-verified` |

## Cash-integrity check

- The certification fee and reinstatement fee are ledger entries (debit `marketing`, credit `cash`) with `accountBalanceCents(ledger, 'cash')` persisted; a failed gate posts nothing.
- The premium is only realised inside a sale price; there is no standalone "pay premium" tool. A caller cannot add cash directly.
- `resolveCertificationSale` never mints a premium for an incomplete or suspended claim (`requireRecords: true`).
- Night audit fraud fines are posted through `settleCertificationFraudFines` from the audit outcome, not caller input.

## Recovery-quality findings

- **PF-02 (High)** — `reinstateCertification` (`certifications.ts:1068`) rebuilds the application without copying `records` (or the suspension fields, intentionally), so after a suspension + reinstatement the persisted evidence is gone. `certificationRecordsComplete` then reports false for **all** years since `startedAt` until the agent re-files every year. The `recordCount` integer is preserved while `records` is empty (`applicant.recordCount` stays e.g. 1, `records: []`), so `get_certifications` shows a misleading count with `recordsComplete: false`.
- **PF-01 (Critical)** — a crops-only farm cannot recover from a missing record at all through field evidence.
- **PF-05 (Low)** — the withheld-premium alert routes to `apply_certification`, which returns `ALREADY_ENROLLED`; the agent must infer `log_certification_record`.
- **PF-04 (Low)** — after a suspension, observation still suggests `log_certification_record` rather than `reinstate_certification`.

## Evidence matrix

| Gate | Check | Evidence class | Result |
|---|---|---|---|
| Failure | Invalid id / practice / cash / duplicate / evidence shape each returns a specific code | `source-verified` | Pass |
| Safe | Rejections leave state unchanged | `source-verified` | Pass |
| Safe | Forged premium/record cannot mint cash | `source-verified` | Pass |
| Recoverable | Missing record has an actionable next tool in spot/elevator response | `source-verified` | Pass (but field path blocked, PF-01) |
| Recoverable | Suspension can be lifted in-season | `source-verified` | Pass with PF-02 data loss |
| Duplicate | Duplicate enrolment and duplicate premium are bounded | `source-verified` | Pass |
