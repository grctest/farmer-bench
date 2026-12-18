# Stage 7 — Credit access (applications → disbursements → term loans → interest → cash/debt → NAV)

**Gate result:** Fully functional technically; economic viability **not verifiable**. No runtime probe; all claims **source-verified** unless labelled.

## Evidence matrix

| Gate | Status | Evidence (exact symbol) | Class |
|---|---|---|---|
| Exposed | ✔ | `request_credit` (`finance-credit.ts:174`), `borrow_operating_line` (`finance.ts:367`), `repay_operating_line` (`:489`), `repay_term_loan` (`finance.ts:636`), `request_emergency_micro` (`finance.ts:530`), `refinance_loan` in finance entries | source-verified |
| Reachable | ✔ | `M/A/E`; product list `REQUESTABLE_CREDIT_PRODUCTS` (`:111-121`); `get_credit_status` names `request_credit` as the single loan opener (`finance.ts:1476`) | source-verified |
| Executed | ✔ | Handler → `creditDecision` → scheduled `credit_disbursement` → Night `settleDueCreditDisbursements` (`finance.ts:960`) → `issueTermLoan` (`finance.ts:435`) | source-verified |
| Effective | ✔ | Cash/debt term-loan state changes post balanced ledger entries; `creditDisbursementRateKey` persists approved rate; `hasPendingCreditDisbursement` prevents duplicate loans | source-verified |
| Observable | ✔ | `get_credit_status` reports pending cents, term loans, rating, rate, lag, settlement day, next/last application day, `borrowingBaseCents`, line cap, `nextDue`; `CREDIT_DISBURSED` notice | source-verified |
| Settled | ✔ | `issueTermLoan` posts `cash`/`term_loan` once (`:468-495`), unique id guard (`:455`); `assertStateInvariants` and NAV reconciliation in scoring | source-verified |
| Repeatable | ✔ | Scheduled item removed at settlement (`:1026-1028`); rate/pledge funds keys cleared once (`:1016-1019`); monotonic `credit_request_seq` (`finance-credit.ts:435-448`) | source-verified |

## Reconciliation across clean, breached and denied seasons

**Clean season (source-derived).** `request_credit` caps the request at `creditProductCapCents`, computes `navCents = computeNav(state).total`, applies `commercialDenialReason` and `fsaFallbackProduct` (`finance-credit.ts:284-300`), then `creditDecision` approves for A/B/C. Approved amount is capped by `COMMERCIAL_CREDIT_MAX_CENTS`; a guarantee fee, if any, posts immediately; a `credit_disbursement` scheduled row carries the approved rate. At the due day, `settleDueCreditDisbursements` issues a term loan (`CREDIT-<product>-<scheduledId>`) at the stored rate and matures it by `CREDIT_PRODUCT_TERM_DAYS`. `interestAccrualNight` (`lending-night.ts:63-103`) accrues line interest at prime + rating spread + step-up + package spread, term interest, micro interest, services due term loans, settles disbursements, and sweeps negative cash into the line up to `operatingLineCents - debtCents`. `covenantsNight` then checks covenants, rolls the line and applies distress.

**Breached season.** At day 275 the line may freeze (`rolloverOperatingLine`, `lender.ts:1264`); at day 306 breaches are charged (`covenantRemedy`: 25,000c × count fee, 1-point step-up, cure-by 313), and an uncured breach past 313 posts a covenant default and `recordLoanDefaultConsequences` (`lender.ts:1229-1238`) which downgrades the rating and hits lender standing (`credit.ts:667-677`). The step-up is applied to Night line interest (`lending-night.ts:71-85`) and reset only when breaches clear (`lender.ts:1119-1127`). Rating and standing then feed future `creditRateBps`/`lenderStandingTermFactor` (`credit.ts:893-905`, `issueTermLoan` at `finance.ts:458-467`).

**Denied season.** `creditDecision` returns `approved:false` with a machine reason; only adverse commercial applications write `commercial_denial:<product>` (`finance-credit.ts:338-347`); no scheduled row, no loan, no cash. `creditProductAvailable` reports availability reasons consistently with the decision (`credit.ts:779-810`). `record_credit_denial` remains provenance-only and cannot unlock government credit.

**NAV / ledger.** `computeNav`/`computeDetailedNav` read posted ledger balances; scoring is lien-agnostic and a pledged lot is measured once (scoring.md §NAV and outcomes; no collateral-value reference in `scoring.ts`). `assertNavBreakdownReconciles` and `assertStateInvariants` are the reconciliation guards; `terminalSettlementPosting` only posts on the forced basis (`season/attempt.ts`, scoring.md §Optional NAV buckets).

## What remains unverifiable

- No fixed-seed 365-day dispatcher run was executed (operator forbade tests; no authorization for the optional probe). Therefore **no claim of runtime success, repeatability to terminal state, or persona profitability is made**.
- Published artifacts are dated evidence only: `docs/reference/scripted-year-baseline.json` carries 120 lens counterfactuals on seed 3 with all three reference attempts `profitable:false` (scoring.md §NAV and counterfactual evidence) — **committed-artifact**, for other lenses, not this persona. Seed 1 profitability or generic reference profitability is explicitly not evidence of this persona (prompt §2).
- Source-derived **impossibility checks only**: guarantee disbursement past day 365 is refused (`LEAD_TIME_EXCEEDS_HORIZON`, `finance-credit.ts:383-409`); capex marker resets on day 1; cure-by 313 lies inside the 365-day horizon. These prove certain branches are reachable/unreachable in principle, not that a dispatcher path succeeds.

**Seed / ruleset / opening / horizon disclosure:** no seed was executed. The benchmark's canonical frame used by committed artifacts is a 365-day horizon, standard ruleset and the committed opening state; reference counterfactuals fall back to seed `'3'` (`LENS_COUNTERFACTUAL_FALLBACK_SEED`, scoring.md). These are **committed-artifact** facts, not runtime evidence for this audit.

Fixes & regressions: none originating in this stage; cross-stage findings apply ([LEND-01], [SCHEMA-01], [PLEDGE-01]).
