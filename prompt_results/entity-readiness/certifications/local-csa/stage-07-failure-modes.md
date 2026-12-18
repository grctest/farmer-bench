# Stage 7 - Failure modes and recovery

- Persona: seed `1`, ruleset `realism_v1`, `standard` canonical opening, horizon 365 days / 1,460 ticks.
- Runtime: **not re-probed**. Verdict: **Partial**.

## Question

For ineligibility, a missed deadline, a lapsed record, an ineligible crop/outlet, a caller-forged premium and duplicate enrolment/payment: is each rejection specific, non-destructive and recoverable without minting cash?

## Evidence matrix

| # | Failure | Specific? | Non-destructive? | Recoverable in-run? | Exact symbol | Verdict |
|---|---|---|---|---|---|---|
| 7.1 | Ineligibility (no covered crop acreage) | yes - `FIELD_PRACTICE_INELIGIBLE` + reason | yes - original state | yes - plant a covered crop or hold base acres | `certificationPracticeReady`; `apply_certification` handler | pass (no `enablingTool` field) |
| 7.2 | Missed deadline | no annual-record deadline exists; the audit is the consequence | yes | paid reinstatement or next year | `namedDeadlines`; `auditCertificationsNight` | partial |
| 7.3 | Lapsed record caught by audit | yes - suspension, 50,000c fine, violation, `CERTIFICATION_PREMIUM_WITHHELD` on the sale | status change, not corruption | yes - `reinstate_certification` (another full fee) | `auditCertificationsNight`, `settleCertificationFraudFines`, `resolveCertificationSale` | partial (LCSA-01) |
| 7.4 | Ineligible crop at `food_hub` | yes - `VALIDATION_ERROR` "channel does not accept this crop" | yes | pick a compatible crop | `market-channels.ts` crop gate | pass |
| 7.5 | Eligible crop at a non-requiring outlet | **no** - premium silently 0, no withheld reason (the outlet filter runs before `eligiblePremiumPct`) | yes | use `food_hub` | `certificationPremiumPct` outlet branch | partial |
| 7.6 | Caller-forged premium | no caller premium key is read; price/grade keys echoed | yes | n/a | `IGNORED_SALE_PRICE_ARGS`; `certificationOutletMatches` boolean branch | latent (CER-12) |
| 7.7 | Duplicate enrolment | yes - `ALREADY_ENROLLED` with application id | yes | use the existing application | `apply_certification` handler | pass |
| 7.8 | Duplicate premium payment | no - the per-call proration resets the acreage cap | n/a | n/a | `certificationPremiumPct` | **fail** (CER-02) |
| 7.9 | A cashless farm caught by the audit | yes - fine posts to `accounts_payable` | yes | pay the payable | `settleCertificationFraudFines` | pass |
| 7.10 | Records filed while suspended | accepted but cannot restore completeness (`status !== certified`) | yes | `reinstate_certification` | `certificationRecordsComplete` | partial (LCSA-02) |
| 7.11 | Paid reinstatement | yes - `OK` with status/fee | **no** - drops records | next audit is re-armed | `reinstateCertification` | **fail** (LCSA-01) |
| 7.12 | Seeded audit miss | yes - `lastAuditPassed: false`, skip marker | yes | file records; next year draws again | `auditCertificationsNight` | pass |
| 7.13 | Unreachable program enrolled with `confirm` | yes - disclosed "no premium will be paid" | fee charged intentionally | no (carryover only) | `certificationUnreachableThisRun`; `CONFIRM_REQUIRED` | pass by design |

## Full trace

- **Public tool/action.** `apply_certification`, `log_certification_record`, `get_certifications`, `reinstate_certification`, `sell_direct`, `compile_audit_packet`.
- **Schema and availability.** As in stages 2-5; no certification-domain state gate.
- **Handler/engine mutation.**
  - Enrolment refusals return `state` untouched before `postLedgerEntry`.
  - Audit catch: `suspendCertification` + `recordViolation` + `settleCertificationFraudFines`.
  - Reinstatement: `postLedgerEntry(marketing/cash)` + `reinstateCertification`.
  - Sale: `resolveCertificationSale` then `sellSpotLot`; a later refusal returns `preAuditState`.
- **Scheduler/Night caller.** `settlementSweepsNight` → `auditCertificationsNight`; the inspection lottery can price uninspected violations.
- **Persisted state and invariants.** Suspension stamps, violations, `programsState` markers; checked by `assertCertifications` and `assertProgramsState`.
- **Observation/alert.** `get_nmp_status` certification row, `get_certifications`, deadlines, `regulatorStanding` (`openViolations`).
- **Ledger/NAV settlement.** Fine (`fines`/`cash`/`accounts_payable`), reinstatement fee (`marketing`/`cash`), suspension NAV mark (LCSA-04).

## Findings

- **CER-02 (High).** Duplicate premium across split sales.
- **LCSA-01 (High).** Reinstatement destroys records.
- **LCSA-02 (Medium).** Suspension not announced; wrong enabling tool.
- **LCSA-03 (Medium).** The labour audit reports a missed draw as passed and suspends without the fraud record/fine.
- **CER-12 (Low).** Boolean outlet contract.
- **LCSA-10 (Low).** Deadline drift.
