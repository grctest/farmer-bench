# Findings and fixes - certified-organic + ecosystem-services farmer

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: **not re-probed**.

Ranked: Critical, High, Medium, Low.

## F09-01 - Multi-year organic premium is unreachable inside one 365-day run

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/certifications.ts#certificationUnreachableThisRun`, `src/farmbench/catalog/data/certifications/certifications.json` (`organic`)
- **Why:** `organic` has `transition_years: 3`; `certificationUnreachableThisRun` is `transition_years*365 > 365 - clock.day` (`certifications.ts:180`), which is always true in a one-year run. `apply_certification` returns `CONFIRM_REQUIRED` and no 18% premium can be paid. Only `organic_transitional` (0 years, 9%) pays in-season.
- **Exact fix:** Keep the multi-year organic row as carryover-only but make the intent explicit in the catalog description and in `get_certifications` (already `premiumCarryoverOnly`). If a full organic premium is meant to be reachable, add a prorated in-season organic profile or reduce the transition to a value that fits the horizon; otherwise close this as documented-by-design rather than an open defect.
- **Positive regression scenario:** apply `organic_transitional` on day 1, file two corroborated records, sell an eligible crop, assert a 9% premium is paid.
- **Negative regression scenario:** apply `organic` on day 1 with `confirm: true`, advance 365 days, assert no organic premium is ever paid and `get_certifications.unreachableThisRun` stays true.

Re-verified: `organic` is still `transition_years: 3`, `premium_pct: 18`
(`certifications.json:8-10`) and `certificationUnreachableThisRun` is still
`transition_years * 365 > 365 - clock.day` (`certifications.ts:176-181`).
`organic_transitional` is still 0 years / 9% (`certifications.json:37-40`).
Fix assessment: valid as written - this is a product-policy decision, and the
proposed regression pair is the right discriminator. (source-verified)

## F09-02 - Certification record corroboration uses work-order due date, not completion date

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/certifications.ts#certificationEvidenceCorroborated`
- **Why:** field evidence is matched with `order.dueDay === evidence.day && order.dueYearIndex === evidence.yearIndex` (`certifications.ts:496-502`). A work order that completed after its due date can still substantiate a record dated at the due day, so the record can claim work earlier than it actually happened.
- **Exact fix:** Prefer a persisted completion day/year on `WorkOrderState` when present (fall back to due date only for legacy orders), and require `evidence.day >= completionDay`.
- **Positive regression scenario:** complete a work order on its due day, file a record for that day, assert `log_certification_record` returns OK.
- **Negative regression scenario:** complete a work order after its due day, file a record dated at the due day, assert it is rejected with `VALIDATION_ERROR`.

Re-verified: the match is still `order.status === 'complete' && order.dueDay ===
evidence.day && order.dueYearIndex === evidence.yearIndex`
(`certifications.ts:496-502`). Fix assessment: valid - `WorkOrderState` already
carries optional `completedYearIndex`/`completedDay`
(`state/advanced-systems-state.ts:111-114`), so the preferred branch is
available today; keep the due-date fallback for legacy orders. (source-verified)

---

## New findings (enhancement pass)

## NEW-01

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/programs.ts#cancel_ecosystem_enrollment`
  (1208-1216) versus `src/farmbench/engine/ecosystem-markets.ts#ecosystemYearsHeld`
  (825-833) and `#ecosystemPendingClawbackCents` (836-847).
- **Why:** the cancel handler computes `yearsHeld =
  clock.yearIndex - record.startedYearIndex` with no day-of-year adjustment,
  while the published pending-clawback preview subtracts a year whenever
  `clock.day < record.startedDay`. Except on the anniversary day, the handler
  therefore counts one more held year than the preview. When
  `permanenceYears` sits at that boundary, `ecosystemPermanenceClawback`
  (`:793-805`) charges the 2x permanence clawback according to the preview but
  the handler cancels with no clawback - an agent that cancels between the
  year boundary and the anniversary escapes a fine the status tool said was
  due (and can do so for most of the year, not one day).
- **Exact fix:** use the same `ecosystemYearsHeld(record, clock)` helper in the
  cancel handler (export it or move the calculation into
  `cancelEcosystemEnrollmentRecord`), so preview and charge share one
  authority.
- **Positive regression:** a verified record started day 200, `permanenceYears:
  2`, clock at year 2 day 100 → preview and cancellation both report
  `yearsHeld: 1` and both charge the permanence clawback.
- **Negative regression:** clock at year 2 day 200 (anniversary) → both report
  `yearsHeld: 2`, no permanence clawback; a non-verified record still yields
  zero clawback.

## NEW-02

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/programs.ts#cancel_ecosystem_enrollment`
  (1212-1284); `src/farmbench/engine/ecosystem-markets.ts#cancelEcosystemEnrollmentRecord`
  (600-620).
- **Why:** when the permanence period is satisfied and the caller passes no
  `reversalPct` (clamped to 0 at `programs.ts:224-227,1216`),
  `ecosystemPermanenceClawback` returns `status: 'verified'`, so the record is
  left verified with its credits intact - yet the handler returns
  `cancelled: true` and `clawbackCents: 0` (`programs.ts:1268-1283`). The agent
  is told the enrollment was cancelled while it can still settle at expiry,
  and the same call can be repeated with no state change.
- **Exact fix:** only report `cancelled: true` when
  `cancellation.clawback.status === 'cancelled'`; otherwise return the record
  unchanged with an explicit code/reason such as `NO_REVERSAL` (or require a
  positive `reversalPct` for a verified record that has met permanence).
- **Positive regression:** cancel with `reversalPct: 50` on a permanence-met
  record → record becomes cancelled, half the credit payment is posted as a
  fine, and the response says `cancelled: true`.
- **Negative regression:** cancel with no `reversalPct` on a permanence-met
  record → record stays verified, the response does not claim cancellation,
  and a later expiry still settles the credits once.

## Resolved / not findings

- Ecosystem evidence is state-bound: `verifyEcosystemCreditsFromState` requires `ecosystemEvidenceValid(..., state)` and `ecosystemFieldPracticeEligible` (`ecosystem-markets.ts:498-578`).
- `auditCertificationsNight` has a live Night caller (`engine/finance/lending-night.ts:147`).
- `recordCompletedWorkOrder` has a live scheduler caller (`engine/scheduler/index.ts:2345`).
- All crop sale outlets pass `saleUnits`, so the premium proration is consistent.

## Enhancement pass summary

| Finding | Disposition | Evidence |
| --- | --- | --- |
| F09-01 | Confirmed | `certifications.json:8-10,37-40`; `certifications.ts:176-181` |
| F09-02 | Confirmed | `certifications.ts:496-502`; `state/advanced-systems-state.ts:111-114` |
| NEW-01 | New | `programs.ts:1208-1216`; `ecosystem-markets.ts:793-805,825-847` |
| NEW-02 | New | `programs.ts:224-227,1212-1284`; `ecosystem-markets.ts:600-620,807-810` |

Counts: 2 confirmed / 0 corrected / 0 invalidated / 2 new. Runtime not re-probed.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-ECO-CLAWBACK` - Eco clawback caps at cash, accrues payable, day-adjusted years-held. Source: `engine/ecosystem-markets.ts; tools/registry/programs.ts; engine/land-enterprises.ts`. Test: `tests/unit/engine/enh-eco-clawback.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
