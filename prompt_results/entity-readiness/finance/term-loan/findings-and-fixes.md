# Findings and fixes — term loan (current source)

All findings re-derived from git `4c62961e38f42ee96f835bfa86c49eb29e50672b`, **source-verified**. No code was modified; no tests were run. Severity scale: Critical (core-loop blocker / state corruption / harness crash / money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localized schema/document/helper drift).

| ID | Severity | Stage | One-line |
|---|---|---|---|
| TL-A | **High** | 1/3/8 | `request_credit` provider schema admits a caller rate key that is silently ignored; a premium key is falsely recorded as handler-read |
| TL-B | Medium | 2/8 | `request_credit` collateral attachment bypasses eligibility validation |
| TL-C | Medium | 4/5/8 | Night auto-draws post no notice and no `no_new_debt` marker |
| TL-D | Medium | 4/7/8 | Term-loan default posts no notice or alert |
| TL-E | Low | 3/7 | Rate quotes omit the standing factor applied at issuance |
| TL-F | Low | 4/9 | `refinance_loan` does not re-apply standing and does not guard a cross-year replacement |
| TL-G | Low | 7 | Ordinary term-loan deadline names a read-only tool instead of `repay_term_loan` |

---

## TL-A — High — caller rate/premium keys in `request_credit` surface are silently ignored

- **Where**: `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` (`request_credit` entry at :149-165) and `#PRICE_ARGS_USED_BY_TOOL` (`:791`, `request_credit: ['premiumCents']`); `src/farmbench/tools/registry.ts#mutationToolArgKeys` (`:392`) and `#fallbackInputSchema` (`:435`); `src/farmbench/tools/registry/finance-credit.ts#request_credit` (`ignoredArgs` at :232-251); `src/farmbench/runner/tool-validation.ts#unsupportedToolArgs` (`:134`) and `src/farmbench/tools/input-schema-fallbacks.ts#handlerArgSurfaceFor` (`:680`).
- **Why**: `request_credit` has no hand-written schema, so its provider surface is generated from `fallbackArgKeysFor('request_credit')`. `mutationToolArgKeys` keeps `premiumRate` because the token `rate` occurs in the tool description, but the handler never reads `premiumRate` and never adds it to `ignoredArgs`. `unsupportedToolArgs` does not reject it because `handlerArgSurfaceFor` uses the same broad fallback inventory. A caller-supplied rate is therefore silently discarded — an advertised capability that is dead and materially misleading. `PRICE_ARGS_USED_BY_TOOL` also falsely declares `premiumCents` handler-read, so a schema-narrowing change could re-admit a caller premium. The prompt explicitly treats a caller-supplied rate/premium/deadline as a finding.
- **Fix**: In `input-schema-fallbacks.ts`, remove `premiumRate`, `premiumCents`, `salesClosingDay`, `acreageReportDay`, `premiumDueDay`, `loanId`/`loan_id` from `TOOL_ARG_KEYS_BY_NAME['request_credit']` unless the handler reads them, and delete `request_credit: ['premiumCents']` from `PRICE_ARGS_USED_BY_TOOL`. If any key must remain provider-visible for compatibility, add it to `request_credit`'s `ignoredArgs` echo in `finance-credit.ts` (and add an `AUDITED_TOOL_ARG_KEYS['request_credit']` `echoed` row) so the ignored-argument policy is satisfied. Keep `amountCents`/`amount`, `product`, and the genuinely echoed filing/rate-tenor keys.
- **Positive regression**: an authorized fixed-seed call to `request_credit` with only `product`, `amountCents` and valid prerequisites returns `OK` and one scheduled disbursement at the state-derived rate; the provider schema lists no `premiumRate`/`premiumCents` key (or the result echoes them in `ignoredArgs`).
- **Negative regression**: a call supplying `premiumRate: 999` is rejected at the boundary with `unsupportedArgs` (or echoed verbatim with no change to `rateBps`); no funds key or loan rate reflects the caller value.

## TL-B — Medium — `request_credit` collateral attachment is not eligibility-validated

- **Where**: `src/farmbench/tools/registry/finance-credit.ts#request_credit` (`:492-514`, `recordPendingPledge`); `src/farmbench/engine/lender.ts#recordPendingPledge` (`:651`, non-blank only), `#recordCollateralPledge` (`:637`); `src/farmbench/engine/finance.ts#settleDueCreditDisbursements` (`:998-1015`); contrast `finance-credit.ts#pledge_collateral` (`:808-845`).
- **Why**: `pledge_collateral` refuses stored lots without a live warehouse receipt (`INELIGIBLE_COLLATERAL`) and ids that resolve to no real machine/structure/lot (`UNKNOWN_COLLATERAL`). The `request_credit` `collateralId` path writes a pending marker with only a non-blank check, and the Night disbursement records the pledge with the same unchecked helper. A phantom `collateral_pledge:<id>` marker results; no cash is minted because `collateral_value:<id>` resolves null, but the marker can block a future lot of the same id and pollutes `get_lender_status` collateral lists.
- **Fix**: Route the `request_credit` collateral attachment through the same authority: call `resolveCollateralValueCents(state, collateralId)` and `hasWarehouseReceipt` for stored lots before `recordPendingPledge`, returning `INELIGIBLE_COLLATERAL`/`UNKNOWN_COLLATERAL` with the same `enablingTool` as `pledge_collateral`. Re-check at `settleDueCreditDisbursements` (or reuse a single `pledgeCollateralIfEligible(state, id)` helper used by both the tool and the Night path) so a state change during the lag cannot install an ineligible pledge.
- **Positive regression**: `request_credit` with a real, receipted lot id attaches an eligible pledge and the Night disbursement publishes borrowing-base headroom at the 60% advance rate.
- **Negative regression**: `request_credit` with a syntactically valid but nonexistent id, or a stored lot without a receipt, returns the specific code, posts no pending marker and leaves `state.programsState.applications` unchanged.

## TL-C — Medium — Night auto-draws are silent and unmarked for the `no_new_debt` covenant

- **Where**: `src/farmbench/engine/finance.ts#serviceDueTermLoans` (`:667-681`, `borrowOperatingLine` to service a due loan) and `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight` (`:91-101`, auto-cover of negative cash). Contrast `src/farmbench/tools/registry/finance.ts#borrow_operating_line` (`:435-467`, writes `lender_consent:new_debt` or `withCovenantMarker(..., COVENANT_NEW_DEBT_MARKER)`); reader `src/farmbench/engine/lender.ts#covenantInputsFromState` (`:1054-1058`).
- **Why**: Two Night paths increase `finance.debtCents` through `borrowOperatingLine` without a notice and without the year-scoped `new_debt_without_consent` marker that the manual tool writes. The change is visible only as a generic `Operating line draw` ledger memo and a cash/debt delta. An agent cannot attribute the draw to a specific loan, and the `no_new_debt` covenant does not fire for it (though `max_debt_to_nav`/working-capital covenants still see the debt). This is hidden state and a compliance asymmetry, not money creation.
- **Fix**: Add a single engine recorder (e.g. `recordEngineLineDraw(state, cents, reason, clock, loanId?)`) used by both Night call sites: apply `borrowOperatingLine`, append a bounded `NOTICE-AUTO-DRAW-<loanId|reason>-<year>-<day>` notice with drawn cents and resulting line balance, and explicitly decide/record covenant consent (write `COVENANT_NEW_DEBT_MARKER` for unconsented draws, or a documented consent marker). Keep the existing tool path semantics unchanged.
- **Positive regression**: a due loan with insufficient cash produces the notice naming the loan, the exact cents drawn and the remaining line balance, and the ledger/loan equality invariant still holds.
- **Negative regression**: a loan fully covered by cash draws nothing and emits no notice; a manual unconsented `borrow_operating_line` still records `new_debt_without_consent:<year>` and breaches at day 306.

## TL-D — Medium — term-loan default is remembered but never announced

- **Where**: `src/farmbench/engine/finance.ts#serviceDueTermLoans` (`:682-700`) and `#termLoanDefaultSettled` (`:503`); `src/farmbench/engine/credit.ts#recordLoanDefaultConsequences` (`:667`); `src/farmbench/engine/reputation.ts#recordDefaultReputation` (`:262`); contrast covenant default notices `src/farmbench/engine/lender.ts:1201/:1242`.
- **Why**: A shortfall default downgrades the rating, hits lender reputation, sets `defaultedLoanId` and a once-marker, but posts no notice. The agent learns of it only by polling `get_credit_status`/`get_lender_status` or the lender observation slice. A major standing/credit event with no alert is material agent friction and conflicts with the prompt's requirement that alerts disclose state and the next enabling tool.
- **Fix**: In the default branch of `serviceDueTermLoans`, append a stable `NOTICE-TERM-LOAN-DEFAULT-<loanId>` notice carrying `loanId`, `outstandingCents`, the resulting lender score/rating and `enablingTool: 'repay_term_loan'` (or `get_insolvency_status` when insolvent). Dedupe with the existing `term_loan_default_settled:<id>` marker so a replay cannot mint a second notice.
- **Positive regression**: a loan that cannot be serviced posts exactly one default notice with the outstanding balance and next tool; `defaultedLoanId` and the rating/reputation hits are persisted.
- **Negative regression**: a loan paid from cash (or via the operating line) posts no default notice; a second Night pass on an already-defaulted loan emits no duplicate notice and no second reputation hit.

## TL-E — Low — credit rate quotes omit the standing factor applied at issuance

- **Where**: `src/farmbench/tools/registry/finance.ts#get_credit_status` (`:1425-1431`) and `src/farmbench/tools/registry/finance-credit.ts#request_credit` result `rateBps` (`:551`); applied rate `src/farmbench/engine/finance.ts#issueTermLoan` (`:458-467`) via `credit.ts#lenderStandingTermFactor` (`:902`).
- **Why**: Quotes use raw `creditRateBps`, while the disbursed loan's `annualInterestBps` is multiplied by the standing factor. `get_credit_status` separately publishes `lenderStandingFactor`, so the input is disclosed, but the headline quoted rate does not equal the posted rate when standing ≠ 50.
- **Fix**: Publish `standingAdjustedRateBps = Math.round(rateBps * lenderStandingTermFactor(state))` beside `rateBps` in both result payloads (and use it in `get_credit_status`'s `hypothetical.rateBps` under `whatIf`). Do not change settlement authority.
- **Positive regression**: at neutral standing the two rates are identical; at a lowered lender score the quoted adjusted rate equals the `annualInterestBps` on the disbursed loan.
- **Negative regression**: a caller-supplied `primePct`/`rateBps` never changes either quoted rate; status remains read-only.

## TL-F — Low — `refinance_loan` does not re-apply standing and does not guard a cross-year replacement

- **Where**: `src/farmbench/tools/registry/finance.ts#refinance_loan` (`:781-818`, replacement terms and horizon check).
- **Why**: The replacement rate is `loan.annualInterestBps + REFINANCE_RATE_STEP_UP_BPS`, preserving the rate embedded at original issuance; a standing change between issuance and refinance is not reflected. The validity check accepts `dueYearIndex = loan.dueYearIndex + 1` even when that year is beyond the current 365-day horizon, so the result can disclose a maturity the run will never service (the debt still counts in NAV and can be repaid voluntarily).
- **Fix**: Re-derive the replacement rate from persisted standing (e.g. store the base rate separately or divide out the old factor and re-apply `lenderStandingTermFactor(state)`), and return a bounded `CROSS_YEAR_REFINANCE` advisory with `nextApplicationYearIndex` when `dueYearIndex > state.clock.yearIndex` (without blocking the refinance). Remove/echo any residual `rating`/`primePct`/`consent` keys if they ever reach the provider schema.
- **Positive regression**: after a lender score drop, a refinanced loan carries the re-priced rate plus the published step-up; a same-year refinance returns `OK` with a serviceable due day.
- **Negative regression**: a second refinance returns `ALREADY_REFINANCED`; a cross-year replacement discloses the horizon instead of silently promising an unreachable maturity.

## TL-G — Low — ordinary term-loan deadline names a read-only enabling tool

- **Where**: `src/farmbench/engine/observe-alerts.ts#namedDeadlines` (`:694-703`, `emergency ? 'repay_term_loan' : 'get_upcoming_obligations'`).
- **Why**: The emergency-micro branch names `repay_term_loan`, but an ordinary term loan's due-date row points only at `get_upcoming_obligations`, a read-only projection. An agent that wants to repay early or avoid the Night auto-draw is not told about the actual action tool, even though `repay_term_loan` is registered and available. This is localized agent friction, not hidden state; the Night still auto-services the loan.
- **Fix**: Point ordinary term-loan `term_loan:due:<id>` rows at `repay_term_loan` (or add a second `actionTool: 'repay_term_loan'` beside the payable-wall hint), keeping `get_upcoming_obligations` as the disclosure read. Ensure the tool reference survives `validateRegisteredToolReference` (`observe.ts:3971`).
- **Positive regression**: a near-due ordinary term loan surfaces a deadline whose enabling tool resolves to registered `repay_term_loan`; a call to that tool with the loan id retires the loan once.
- **Negative regression**: an emergency micro deadline still names `repay_term_loan`; an unknown loan id returns `UNKNOWN_LOAN` without posting.

---

## Historical / resolved (not re-reported)

Prompt TL-01, TL-02, TL-03, TL-04, TL-06 and prior TERM-B/TERM-D are resolved in current source as documented in `README.md`. TL-05 (no entity-specific seed-1 interest evidence) remains a caveat: economics are Not verifiable without an authorized probe.
