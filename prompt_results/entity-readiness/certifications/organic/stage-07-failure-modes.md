# Stage 7 — Failure modes and recovery

Scope: ineligibility, missed deadline, lapsed record, ineligible crop/outlet,
caller-forged premium, duplicate enrolment or payment. Each rejection must be
specific, non-destructive and recoverable without minting cash.

## Outcome

**All enumerated failure paths are specific, non-destructive and recoverable.**
The only residual weaknesses are evidence duplication (CER-10) and an
unexplained zero premium for an uncovered crop (see note). The realistic
in-year organic failure is enrolment ineligibility or a wasted fee; every
rejection returns the pre-call state.

## Failure matrix

| Failure | Trigger | Result code / consequence | State effect | Recovery / enabling tool |
|---|---|---|---|---|
| Unknown certification | bad `certification` id | `UNKNOWN_CERTIFICATION` with `{certificationId}` | none | call `get_certifications` and use a listed id |
| Duplicate enrolment | existing non-expired application for same id | `ALREADY_ENROLLED` with existing `applicationId` | none | use the existing application; `log_certification_record` or wait for expiry |
| Invalid acres | non-finite, ≤0 or > total farm acres | `VALIDATION_ERROR` with `{acres,totalAcres}` | none | pass acres ≤ total farm acres |
| Transition unreachable | `organic` without `confirm:true` | `CONFIRM_REQUIRED` with `unreachableThisRun`, `daysRemaining`, `feeCents`, reason | none | accept the cost with `confirm:true` or choose `organic_transitional` |
| Practice ineligible | no eligible-crop acreage/history | `FIELD_PRACTICE_INELIGIBLE` with reason | none | grow/record an eligible crop; re-apply |
| Insufficient cash | `cashCents < feeCents` | `INSUFFICIENT_FUNDS` with `requiredCents` | none | `borrow_operating_line` / sell |
| Missing record | certified claim, annual records incomplete | premium withheld; `premiumWithheldReason`, `CERTIFICATION_PREMIUM_WITHHELD` notice, `enablingTool: log_certification_record` | sale settles at base; audit marker may persist | `log_certification_record` with completed work evidence |
| Ineligible crop | crop not in `crop_ids` | `premiumPct: 0` (no withheld reason because the claim never covered it) | none | sell a covered crop or accept base price |
| Ineligible outlet | channel `requires_certification: local_csa` | `CERTIFICATION_REQUIRED` with `required` | none | use an un-gated channel or obtain the required program |
| Caller-forged premium | `premiumPct` / price args on a sale | no such accepted arg; caller price/premium keys are ignored/echoed | none | acquire real certified status |
| Duplicate payment | repeat `apply_certification`; `reinstate_certification` when not suspended | `ALREADY_ENROLLED`; `VALIDATION_ERROR` (`application is not suspended`) | none | no second fee posted |
| Audit fraud | seeded draw fires on incomplete records | suspension, `certification_fraud` violation, 50,000¢ fine, premium 0 | status suspended 365 days; fine cash/AP | file records, then `reinstate_certification` for `fee_cents_per_acre × acres` |

## Trace detail

1. **Ineligibility.** `apply_certification` evaluates all gates before any
   mutation. The rejected call returns the original `state`, so an agent can
   rewrite and retry without a ledger entry. The gate order puts
   `CONFIRM_REQUIRED` before the practice check, so an unreachable program on an
   ineligible farm first asks for confirmation and only then reports
   `FIELD_PRACTICE_INELIGIBLE`; both are non-destructive and specific.
2. **Missed deadline.** There is no in-year organic deadline. The transition
   completion date is published (`transitionCertifiedYearIndex/Day`,
   `transitionDaysRemaining`); failing to act has no clock penalty in year 0.
   When a certified application misses a year's records, the premium is
   withheld at every sale and the seeded audit can suspend.
3. **Lapsed record.** The withheld-premium response names the incomplete
   application ids and the enabling tool. A sale is not blocked, so the agent
   can still liquidate inventory at base price while correcting records. This is
   the documented design ("nothing here blocks a sale") and avoids trapping
   stock.
4. **Ineligible crop / outlet.** `certificationCoversCrop` fails closed for
   non-covered crops. A channel that explicitly requires a different
   certification is refused with `CERTIFICATION_REQUIRED` before pricing. Note
   the crop route returns a silent 0% with no `premiumWithheldReason`; see the
   Low note below.
5. **Caller-forged premium.** No sale handler declares a certification/premium
   argument. The elevator handler explicitly echoes caller `priceCentsPerBu`,
   `basisCentsPerBu`, `premiumCentsPerBu` in `ignoredArgs`; spot/direct/specialty
   resolve from engine quotes. There is no code path from a caller field to
   `premiumPct`.
6. **Duplicate enrolment / payment.** Duplicate applications are blocked while an
   application is not expired. `reinstate_certification` additionally requires
   derived status `suspended`, so repeating it returns `VALIDATION_ERROR`. The
   only one-shot fee postings are guarded by those preconditions; no path credits
   the applicant.
7. **Audit recovery.** `reinstate_certification` requires the suspension and a
   positive fee; `reinstateCertification` then re-derives status from the clock
   and keeps the original start/record history. The fine is posted once and the
   violation is marked `inspected` to prevent a second lottery fine.
8. **Evidence duplication (CER-10).** `log_certification_record` will accept the
   same corroborated `{fieldId, day, yearIndex, kind}` repeatedly. Combined with
   the multi-year completeness loop, an agent can fill an annual requirement
   without distinct work.

## Lifecycle gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | **Pass** | All failure responses use registered codes (`ALREADY_ENROLLED`, `CONFIRM_REQUIRED`, `FIELD_PRACTICE_INELIGIBLE`, `CERTIFICATION_REQUIRED`, etc.) |
| Reachable | **Pass** | Each failure is reachable from the public surface |
| Executed | **Pass** | Rejections happen in the handler before mutation |
| Effective | **Pass** | Refusals and withheld premiums change the economics |
| Observable / recoverable | **Pass** | Specific reasons and enabling tools returned; reinstate path exists |
| Settled / durable | **Pass** | Fraud fine posts once; suspension bounds persist |
| Repeatable | **Pass** | Retry after correction succeeds; no duplicate fee |

## Findings

- **CER-10 (Low)** — duplicate record calls satisfy the annual requirement.
- **Low note** — an uncovered crop gets `premiumPct: 0` with no reason/notice;
  an agent cannot distinguish "no certification" from "certification exists but
  does not cover this crop".

