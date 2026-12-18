# Stage 1 — Identity and terms (term loan)

Verdict: **Fully functional with one finding (TL-A, High)**. All material claims are **source-verified**; runtime not re-probed.

The instrument is `term loan` (Term loan, a longer-dated amortising loan). Its public identity is the set of finance tools that open, service, repay, refinance and disclose it; its terms live in `TermLoanState` and are derived from catalog/state authorities, not caller labels.

## Evidence matrix

| Gate | Evidence (exact symbol) | Result |
|---|---|---|
| Exposed — exactly one registry entry | `name: 'request_credit'` at `src/farmbench/tools/registry/finance-credit.ts:174`; `name: 'get_credit_status'` at `src/farmbench/tools/registry/finance.ts:1262`; `name: 'repay_term_loan'` at `:636`; `name: 'refinance_loan'` at `:739`; aliases `record_collateral_pledge`/`record_lien_release` at `finance-credit.ts:1409/:1421`. `TOOL_BY_NAME` (`src/farmbench/tools/registry.ts:908`) throws on duplicate names at construction. | Pass |
| Correct phase/domain | `request_credit` phase `M/A/E`, domain `finance`; `get_credit_status` phase `'*'`; all finance domain. | Pass |
| Provider-visible / exported schema | `providerVisibleTools()` (`registry.ts:968`) filters only `placeholder`/`agentSafe`; none of these entries is a placeholder. `exportToolSchemas()` (`registry.ts:1157`) projects the generated schema. | Pass (with TL-A defect in generated schema surface) |
| Schema admits every handler action/alias | `TOOL_ARG_ALIASES` and `REQUIRED_TOOL_ARGS` (`registry.ts:578-580`) cover `amountCents`/`amount`, `loanId`/`loan_id`. `normalizeToolArgKeys` (`registry-types.ts`) mirrors snake→camel. | Pass |
| Terms state-derived | Principal capped by `creditProductCapCents` (`credit.ts:112`); rate by `creditRateBps` (`credit.ts:893`) + `guaranteePricingCents`; term by `CREDIT_PRODUCT_TERM_DAYS` (`credit.ts:817`); persisted under `creditDisbursementRateKey` (`credit.ts:846`) and read by `settleDueCreditDisbursements` (`finance.ts:960`). | Pass |
| Caller rate/premium rejected or echoed | `request_credit` echoes `rating`, `CREDIT_RATE_TENOR_ARG_KEYS`, filing flags, `downPaymentPct`, `guaranteePct` in `ignoredArgs` (`finance-credit.ts:232-251`). **But** `premiumRate` is neither read nor echoed, and `PRICE_ARGS_USED_BY_TOOL['request_credit'] = ['premiumCents']` (`input-schema-fallbacks.ts:791`) falsely marks a premium key as handler-read. | **Fail — TL-A** |
| `get_credit_status` exposes state-derived terms | `termLoans[]` with `id`, `balanceCents`, `annualInterestBps`, `dueYearIndex`, `dueDay`; `defaultedLoanId`, `lenderStandingScore`, `lenderStandingFactor` (`finance.ts:1462-1474`). | Pass (rate-quote caveat TL-E) |
| Maturity validated | `issueTermLoan` (`finance.ts:439-455`) requires non-empty id, positive safe-integer balance, safe-integer rate ≥ 0, due year ≥ current year, due day 1..365, and due strictly after today when in the current year. | Pass |
| Unique id | `issueTermLoan` throws `TypeError` on an existing id (`finance.ts:455`); `refinance_loan` uses `-refi-<seq>` and `ALREADY_REFINANCED` (`finance.ts:760-779`). | Pass |

## Complete trace

- **Public tool / action / schema**: `request_credit` (`action: 'borrow_credit'`, no hand-written `inputSchema`; provider keys from `fallbackInputSchema` → `mutationToolArgKeys`); `get_credit_status` (`action: 'get_credit'`, hand-written `schemaWithExtraArgs('get_credit_status','finance',{amount})`); `repay_term_loan`; `refinance_loan`.
- **Registration and availability predicate**: `financeCreditToolEntries` (`finance-credit.ts:170`) and `financeToolEntries` (`finance.ts:363`), spread into `TOOL_REGISTRY`; `guardedFinanceCreditToolEntries` (`finance.ts:323`) adds the duplicate-financing guard; no `available`/`prerequisite` gate hides these tools in `availableToolsForState` (`registry.ts:1054`).
- **Handler**: `request_credit.invoke` (`finance-credit.ts:180`), `get_credit_status.invoke` (`finance.ts:1271`), `repay_term_loan.invoke` (`:642`), `refinance_loan.invoke` (`:744`).
- **Engine mutation**: `creditDecision` (`credit.ts:385`) underwrites; `creditRateBps` + guarantee pricing set the persisted rate; `settleDueCreditDisbursements` (`finance.ts:960`) issues the loan; `issueTermLoan` (`finance.ts:435`) posts `cash`/`term_loan` balanced entries via `applyEffects`.
- **Scheduler/Night caller**: `interestAccrualNight` (`lending-night.ts:63`) calls `settleDueCreditDisbursements`; composed by `createFinanceSystem` (`finance-system.ts:182`) only when `clock.phase === 'night'` (`finance-system.ts:140`).
- **Persisted state and invariants**: `state.finance.termLoans` (`state/finance-state.ts:13`); `assertFinance` (`state/invariants.ts:1275`) validates each loan and requires `accountBalanceCents(ledger,'term_loan') === sum(termLoans.balanceCents)` (`:1266`).
- **Observation/alert**: `get_credit_status` publishes the term list and standing; `namedDeadlines` (`observe-alerts.ts:694`) emits `term_loan:due:<id>`.
- **Ledger/NAV settlement**: `postLedgerEntry` (`ledger.ts:150`) enforces balanced debits/credits; `computeNav` (`scoring.ts:829`) counts `termLoanDebt` (excluding land mortgages already in obligations).
- **Exact source symbols / evidence class**: all cited symbols above; **source-verified**. No committed artifact or probe used.

## Finding at this stage

**TL-A (High)** — see `findings-and-fixes.md`. `request_credit`'s provider-facing schema (built by `fallbackInputSchema`/`mutationToolArgKeys`, `registry.ts:392` and `:435`) keeps `premiumRate` because the token `rate` appears in the tool description, but the handler at `finance-credit.ts:180-595` never reads `premiumRate` and never adds it to `ignoredArgs`. `unsupportedToolArgs` (`runner/tool-validation.ts:134`) does not reject it because `handlerArgSurfaceFor` (`input-schema-fallbacks.ts:680`) uses the same broad `fallbackArgKeysFor` inventory, so a caller-supplied rate is silently discarded. `PRICE_ARGS_USED_BY_TOOL['request_credit'] = ['premiumCents']` (`input-schema-fallbacks.ts:791`) is stale: the handler reads no premium. This is a caller-supplied-rate surface the prompt explicitly treats as a finding.
