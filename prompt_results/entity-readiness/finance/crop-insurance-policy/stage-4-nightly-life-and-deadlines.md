# Nightly life and deadlines

## Scope

Verify the instrument's nightly or annual lifecycle (premium billing, notice and payment days) runs in `src/farmbench/engine/finance/` and the relevant system, with a specific deadline and a non-destructive missed-deadline path. (Accrual, margin and premium decay do not apply to a fixed-premium crop policy.)

## Stage verdict

**Partially functional (source-verified; runtime not probed).**

The annual lifecycle is fully wired: premium bills on the persisted due day, prevention-planting claims settle on the scheduled day, and crop indemnity settles on day 365; missed deadlines refuse or deny non-destructively. The observation-side payable wall misreports the premium (CI-06) and a lapsed policy (CI-10).

## Evidence matrix

| Deadline / lifecycle | Source symbol | Observed fact | Evidence class |
|---|---|---|---|
| Sales closing | `RMA_DEADLINES.salesClosingDay = 74` → `RMA_INSURANCE_DEADLINES.salesClosingDay = 15` | `enroll_insurance` refuses after the run day; `renew` also refuses after the policy's stored day; refusal is `DEADLINE_PASSED` with no state change | source-verified |
| Acreage report | `RMA_DEADLINES.acreageReportDay = 196` → run day 137 | `file_acreage_report` is the enabling tool; missing/late acreage report voids coverage at settlement through `coverageVoidForFilings` | source-verified |
| Premium due | `RMA_DEADLINES.premiumDueDay = 227` → run day 168 | `insuranceBillingNight` posts on `policy.premiumDueDay` when the policy's coverage year is current and stamps `premiumBilledYearIndex`; only the producer-paid `premiumCents` is charged | source-verified |
| Dec-10 claim cutoff | `RMA_DEADLINES.dec10CutoffDay = 344` → run day 285 | `policyDeadlineDay(policy, 'dec10CutoffDay')` gates prevented planting; `rmaClaimTimeliness` makes a loss after the cutoff late; `report_crop_loss` returns the cutoff in data | source-verified |
| 72-hour notice | `CROP_CLAIM_NOTICE_DAYS = 3`, `rmaClaimTimeliness` | `reportCropLossNotice` sets `claimNoticeMet` true only when both timeliness checks pass; late reports return `INSURANCE_CLAIM_LATE` and are blocked at settlement | source-verified |
| 7-day adjuster hold | `CROP_ADJUSTER_HOLD_DAYS = 7` | `reportCropLossNotice` stamps `adjusterHoldUntilDay`; `cropClaimReadiness` refuses before it clears | source-verified |
| Premium billing caller | `src/farmbench/engine/finance-system.ts#createFinanceSystem` | `insuranceBillingNight` runs fifth in the Night order (after structure wear, before payroll and settlement) | source-verified |
| Year-end settlement caller | `finance-system.ts#createFinanceSystem`; `finance/insurance-night.ts#insuranceSettlementNight` | Day 365 only; runs after payroll; settles one crop-year policy and writes notices | source-verified |
| Prevented-planting settlement caller | `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` | Calls `settleDuePreventedPlanting` before co-op/compliance sweeps, on each due day | source-verified |
| Missed-deadline non-destructiveness | handlers and Night | Refusals return the input state; late notice records an unsuccessful claim + denial at settlement; no cash is minted | source-verified |

## Complete trace

- **Public tools/actions and schemas:** `enroll_insurance` (cancel/renew), `report_crop_loss`, `claim_prevented_planting` in `src/farmbench/tools/registry/insurance.ts`; all phase `M/A/E`. The read-only `get_insurance_status` (`*`) supplies the deadlines.
- **Registration and availability predicate:** one entry per tool; phase-gated only; no hidden state prerequisite. A missing policy reaches the handler and returns `UNKNOWN_POLICY`.
- **Handler:** `enroll_insurance` enforces sales closing; `report_crop_loss` enforces coverage year, 72-hour notice and documents; `claim_prevented_planting` enforces active event, final planting day and Dec-10 cutoff; `appeal_insurance_denial` is the recovery path (see stage 8).
- **Engine mutation:**
  - `insuranceBillingNight` (`insurance-night.ts`) posts `insurance`/`cash`, stamps `premiumBilledYearIndex`, appends `INSURANCE_PREMIUM_DUE`.
  - `insuranceSettlementNight` posts `cash`/`other_income`, stamps `settledYear`/`settledCents`, and appends `INSURANCE_CLAIM_BLOCKED` / `INSURANCE_CLAIM_DENIED` / `INSURANCE_FRAUD`.
  - `settleDuePreventedPlanting` posts `cash`/`other_income`, removes the scheduled item, stamps `pp_paid:` and appends notices.
- **Scheduler/Night caller:** see the caller rows above; `settlementSweepsNight` runs inside the lender tail after `interestAccrualNight`.
- **Persisted state and invariants:**
  - `premiumBilledYearIndex`, `settledYear`, `settledCents`, `claimYearIndex`, `claimLossDay`, `claimReportedDay`, `claimNoticeMet`, `adjusterHoldUntilDay`, `claimDocumentsComplete`; scheduled `prevented_planting_payment` rows; `programsState.funds` PP keys.
  - `assertInsuranceState` bounds all claim dates, settlement year and cents; an invariant check rejects a positive settlement without notice/documents. `assertLedgerBalanced` guards postings.
- **Observation / alert:**
  - `namedDeadlines` pushes the four global RMA dates and four per-policy dates (`sales_closing`, `acreage_report`, `premium_due` with `amountCents`); `observe-views` adds the Dec-10 cutoff; `get_insurance_status` shows the persisted policy terms.
  - `noticeEnablingTool` maps `INSURANCE_CLAIM_BLOCKED` / `INSURANCE_CLAIM_DENIED` to `appeal_insurance_denial`; the upcoming-obligations row is **wrong** for premium amount (CI-06) and includes lapsed policies (CI-10).
- **Ledger / NAV settlement:** premium is a balanced cash/insurance expense; indemnities are balanced cash/other income; fraud fines are balanced; the annual payment has one posting and no second withdrawal.
- **Evidence class:** all source-verified; no runtime probe.

## Stage findings

- **CI-06 (High):** `upcomingObligationItems` passes `policy.premiumCents` through `insuranceSubsidyCents` a second time; `get_upcoming_obligations`, `Observation.cashFlow` and `project_cash_flow` understate the premium due.
- **CI-10 (Medium):** `upcomingObligationItems` includes a crop policy from a prior coverage year when it is not renewed.
- **CI-16 (Low):** sales-closing marker has no crop year (coverage-void check).

