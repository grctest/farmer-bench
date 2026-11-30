# Stage 4 — Disbursement

Verdict: **Partially functional** (one disbursement works; duplicates are possible; horizon edge). Evidence **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Current source | Result |
|---|---|---|
| Unique id | monotonic `credit_request_seq` + `uniqueId` (`finance-credit.ts:350-361`) | Pass |
| Documented lag | `creditProcessingLagDays` = 30/45/60 by rating (`credit.ts:161-175`); scheduled at `day + lag` (`finance-credit.ts:308-310`) | Pass |
| Night settlement | `lending-night.ts:89` → `finance.ts#settleDueCreditDisbursements:668-753` → `issueTermLoan` | Pass |
| One cash posting | `issueTermLoan` posts one balanced `cash`/`term_loan` pair (`finance.ts:396-423`) | Partial (GOV-01) |
| Horizon | `LEAD_TIME_EXCEEDS_HORIZON` when `day+lag>365` (`finance-credit.ts:311-325`) | Fail (GOV-04) |

## Complete trace

- **Public tool**: `request_credit` → `OK` with `scheduledId`, `lagDays`, `disbursementDay`, `rateBps`, `loanId`.
- **Handler**: schedules a `CREDIT_DISBURSEMENT_KIND` item, stores rate under `creditDisbursementRateKey(id)`, increments the sequence; no pending-item dedupe.
- **Engine mutation**: at the due night, `settleDueCreditDisbursements` issues a term loan with a 2,555-day maturity, cleans per-item funds and removes the scheduled item, emits a notice.
- **Night caller**: `finance/lending-night.ts#settlementSweepsNight` (line 89), inside the fixed composer order.
- **Observation/ledger**: one `cash` debit / `term_loan` credit per due item; debt persists through the year boundary and accrues interest separately; NAV reads debt from the ledger.
- **Exact symbols**: `CREDIT_DISBURSEMENT_KIND`, `settleDueCreditDisbursements`, `issueTermLoan`, `creditYearAndDay`, `uniqueId`.

## Findings

GOV-01 (Critical, duplicate disbursement/loan), GOV-04 (Medium, horizon impossibility). The 14-day fallback in stage 5 is GOV-03.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. GOV-01 duplicate approved request still stacks a loan (money-mint risk); GOV-02..05 remain. Post-remediation context: OL-04 horizon guard returns `LEAD_TIME_EXCEEDS_HORIZON` before the guarantee fee posts. Current authoritative symbols: `src/farmbench/engine/credit.ts#lenderStandingTermFactor`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
