# Findings and fixes — term loan

## F-02 — High — term-loan default has no rating or reputation consequence

`src/farmbench/engine/finance.ts#serviceDueTermLoans` (`:578`) and `src/farmbench/engine/lender.ts#checkLenderCovenants` (`:882`) set `finance.defaultedLoanId` only. `src/farmbench/engine/credit.ts#applyRatingEvent` accepts `'defaulted_loan'` (`:430,443`) but grep finds no call with that event; `src/farmbench/engine/reputation.ts#recordDefaultReputation` is called only from `src/farmbench/engine/marketing-contracts.ts:941,1281` for buyer defaults. The advertised "a default is remembered" is true only as a terminal marker, not as tightened future terms.
**Fix:** in the default branches of `finance.ts#serviceDueTermLoans` and `lender.ts#checkLenderCovenants`, write `${CREDIT_RATING_PREFIX}${applyRatingEvent(creditRatingFromApplications(apps),'defaulted_loan')}` via `withApplications` and call `recordDefaultReputation(next, <lender counterparty>, balanceCents)`.
**Positive:** after a default the stored rating drops one band and `request_credit` returns a higher `rateBps`. **Negative:** a timely repayment leaves rating/reputation unchanged.

## F-01 — High — generated provider schemas omit handler arguments

See operating-line pack F-01. Term-loan-specific missing keys: `loanId`, `rating`, `primePct`, `cashFlowProjectionFiled`, `farmPlanFiled`, `newStorage`, `promotionalRateOffered`, `downPaymentPct`, `guaranteePct` (grep 0 hits in `input-schema-fallbacks.ts`). `pledge_collateral`'s `loanId` is echoed into a notice and cannot be sent from a schema-conformant provider call.
**Fix:** extend `COMMON_TOOL_ARG_KEYS` in `src/farmbench/tools/input-schema-fallbacks.ts` or add hand-written schemas in `src/farmbench/tools/registry/finance.ts` and `finance-credit.ts`.
**Positive:** exported `request_credit`/`refinance_loan` schemas contain every key their handlers read. **Negative:** a newly added handler key absent from the schema fails a containment regression.

## F-13 — Medium — reputation multipliers do not change lender terms

`reputationTermsMultiplier` is consumed by `buyer-standing.ts`, `elevator.ts` and `consultation.ts`; `credit.ts#creditRatingFromApplications:403` reads only `programsState.applications`. Fix as in F-02; route the persisted standing into underwriting rather than the caller label.
**Positive:** a blacklisted counterparty gets worse `rateBps`. **Negative:** a neutral score keeps published rates.

## F-03 — Medium — `get_credit_status`/`get_lender_status` under-disclose terms

`src/farmbench/tools/registry/finance.ts#get_credit_status:911-925` and `#get_lender_status:1040-1080` never return `primePct`, all-in `rateBps`, or pledged-collateral status. Fix: add `primePct`, `creditRateBps(...)`, `pledgedCollateralCents`, `nextDue` to result data.
**Positive:** an agent reads rate and next due from one status call. **Negative:** caller-supplied rate override remains ignored.

## F-09 — Medium — loan/covenant deadlines absent from observation

`src/farmbench/engine/observe-alerts.ts#namedDeadlines:378` omits `OPERATING_LINE_DUE_DAY = 275`, `COVENANT_CHECK_DAY = 306` and term-loan due dates. Term loans appear in the payable wall (`obligations-night.ts:133`) but not as named deadlines. Fix: add `push()` entries with `enablingTool: 'get_lender_status'`.
**Positive:** a day-300 observation names the day-306 covenant check. **Negative:** no loan → no phantom deadline.

## F-10 — Low — refinance terms are inline literals

`src/farmbench/tools/registry/finance.ts#refinance_loan:376,385` uses `0.01` fee and `+100` bps inline rather than named published constants. Fix: define `REFINANCE_FEE_PCT`/`REFINANCE_RATE_STEP_UP_BPS` in `src/farmbench/engine/lender.ts` and import them.
**Positive:** description and constant agree. **Negative:** changing the constant updates both handler and status description.

## F-06 — Low — no `issue_term_loan` public tool

`grep -n "name: 'issue_term_loan'"` → 0 hits; term loans open through `request_credit` + Night `settleDueCreditDisbursements`. Fix: either add an alias tool that routes to the same handler or document `request_credit` as the opener in `get_credit_status` result (`enablingTool`).
**Positive:** one documented opener with one handler. **Negative:** no duplicate registration.
