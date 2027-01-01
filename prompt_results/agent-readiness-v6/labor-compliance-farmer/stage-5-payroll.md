# Stage 5 — Payroll

**Goal:** `pay_payroll` with optional `amountCents`/`amount_cents`; Night `settleWorkerPay`; 7-day deadline; workers-comp premium; `payrollPenaltyNight`; partial payments, review withholding, due-date clearing, once-only settlement.

**Stage status: Fully functional** (source-verified). No payroll-specific defect was found in this pass. (The duplicated unfiled-obligation branch inside `payrollPenaltyNight` is reported as F-05 in stage 3.)

> **Post-remediation (2026-12-31): Fully functional.** The duplicated unfiled-obligation branch has been removed from `payrollPenaltyNight`; payroll late penalties remain unchanged. The original audit text is preserved above.

## Public surface

| Item | Value |
|---|---|
| Tool / action | `pay_payroll` / action `pay`, order 49.9 |
| Domain / phase | labor / `M/A/E` |
| Schema | `{action, amountCents, amount_cents, ...generated union}` (`input-schema-fallbacks.json#tools.pay_payroll`); both amount spellings validate |
| Handler | `laborPayrollToolEntries` invoke (`tools/registry/labor-payroll.ts:19`) |
| Engine | `settleWorkerPay` / `failedReviewWithholdingCents` (`engine/labor.ts:402,498`), `payrollPenaltyCents` (`labour-management.ts:785`), `workersCompPremiumCents` (`:801`) |
| Result codes | `OK`, `VALIDATION_ERROR`, `INSUFFICIENT_FUNDS`, `ADVICE_EXPIRED`, `BELOW_ACTION_THRESHOLD` (union-rep hold) |
| Availability | no `available`/`prerequisite`; phase `M/A/E` |

## End-to-end trace

| Gate | Trace | Exact symbol | Class |
|---|---|---|---|
| Exposed | single entry; provider schema carries `amountCents`/`amount_cents` | `labor-payroll.ts:19`, `exportToolSchemas` | source-verified |
| Reachable | requires `state.labour !== undefined` and `wagesPayableCents > 0`; no cash gate (the handler checks total cash) | `labor-payroll.ts:31-38` | source-verified |
| Validation | `amountCents` safe int in `1..wagesPayable`; invalid → `VALIDATION_ERROR` with no state change; defaults to the full bill when omitted | `labor-payroll.ts:39-49` | source-verified |
| Union-rep hold | an active, fresh union-rep advice can refuse payroll with an enabling tool (`manage_consultation`) | `unionRepLabourBlock` (`consultation.ts:1476`) | source-verified |
| Accrual (Night) | each employed hand: `failedReviewWithholdingCents` → `settleWorkerPay` → `wagesPayable += amountCents`; withheld pay goes to `withheldPayCents`; release is `verify_task` | `labor-system.ts:975-1000`, `labor.ts:402` | source-verified |
| Review withholding | only a ticket-derived `failedCriticalPayCents` can withhold (`settleWorkerPay` 410-421); the caller builds its once-key from tickets that *just* failed; a `reviewed_bad` label alone no longer re-withholds the whole accrual | `labor-system.ts:691-704,981-988`, `labor.ts:498-515` | source-verified |
| 7-day deadline | first Night with a payable bill stamps `payrollDueDay`/`payrollDueYearIndex`; `payrollOverdueDays = daysBetween(due, now) - 7`; re-derived every Night from the persisted stamp | `labor-system.ts:1088-1114` | source-verified |
| Deadline visibility | `upcomingObligationItems` emits `payroll-deadline` (due day, amount) and `payroll-now` once overdue; `get_observation.cashFlow` aggregates it | `finance/obligations-night.ts:99-125` | source-verified |
| Payroll late penalty | `payrollPenaltyNight` posts incremental `payrollPenaltyCents(wages, overdueDays) - payrollPenaltyAssessedCents` to `fines`/`cash`; high-water mark stored on `state.labour.payrollPenaltyAssessedCents`; clamped down when a payment shrinks the bill | `finance/payroll-night.ts:91-176` | source-verified |
| Workers-comp premium | on payment, `coveredShare = coveredPay/totalPay` from `workerSeams.workersCompCovered ?? true`; premium = `workersCompPremiumCents(round(amount * coveredShare))`; posts a separate `insurance` debit / `cash` credit and returns `premiumCents` | `labor-payroll.ts:55-118` | source-verified |
| Payment posting | `labor` debit / `cash` credit for `amountCents`; cash check is `amount + premium <= cash`; partial payments reduce `wagesPayableCents` and draw down per-hand `payAccruedCents` up to the accrued total so the same wages are not double-accrued | `labor-payroll.ts:88-180` | source-verified |
| Due-date clearing | on `remaining === 0`: `payrollOverdueDays = 0`, `payrollPenaltyAssessedCents = 0`, and `payrollDueDay`/`payrollDueYearIndex` are omitted (cleared) | `labor-payroll.ts:156-171` | source-verified |
| Once-only settlement | `wagesPayableCents` is state; a second full payment sees zero and returns `VALIDATION_ERROR`; the penalty is incremental and clamped; the ledger has no manual `cashCents` drift (balanced postings + invariant check) | `labor-payroll.ts:31-38`, `payroll-night.ts:91-140`, `state/invariants.ts:286` | source-verified |
| Observation | `pay_payroll` returns `paidCents`, `premiumCents`, `remainingPayableCents`, `coveredHands`, `payBasisCents`, `reviewWithheldCents`; `labourComplianceView` shows assessed penalty/last night; `get_action_capacity` exposes owner/crew hours | source-verified |

## Partial payment and penalty interaction (source arithmetic)

- Day 1 Night: wages accrues, due tick stamped (day 1).
- Day 9 Night: overdueDays = 1 → penalty = `round(wages * (1.02 - 1))`.
- Partial payment of half on day 10 does not clear overdueDays (bill still positive); the next Night re-derives `overdueDays` from the original due tick and charges the delta of the (now lower) cumulative quote; the high-water mark is clamped to the lower quote so a later increase still posts.
- Full payment resets overdue days and the high-water mark, and clears the due stamp.

## Evidence matrix

| Check | Result | Class |
|---|---|---|
| Exposed; both `amountCents`/`amount_cents` accepted | pass | source-verified |
| Partial payment accepted and persisted | pass | source-verified |
| Review withholding bounded to a failed critical ticket | pass | source-verified |
| 7-day deadline stamped and re-derived | pass | source-verified |
| Due-date/penalty high-water cleared on full payment | pass | source-verified |
| Workers-comp premium posted once and disclosed | pass | source-verified |
| Once-only wage/penalty settlement (no double post) | pass | source-verified |
| Payroll deadline visible before due | pass (`get_upcoming_obligations`) | source-verified |
| Runtime probe | not run | — |
