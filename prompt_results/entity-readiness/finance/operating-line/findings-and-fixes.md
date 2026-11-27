# Findings and fixes — operating line

Ranking: Critical (core-loop blocker / corruption / mint), High (advertised capability dead / materially misleading / exploitable / major compliance gap), Medium (partial mechanic / hidden state / material friction), Low (localized drift).

## F-01 — High — generated provider schemas omit handler arguments

The provider-facing `inputSchema` for finance tools is generated from `tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, whose `COMMON_TOOL_ARG_KEYS`/`ALL_TOOL_ARG_KEYS` omit `consent`, `rating`, `primePct`, `loanId`, `positionId`, `side`, `exercise`, `volatilityPct`, `underlyingPriceCents`, `floorPriceCentsPerUnit`, `cashFlowProjectionFiled`, `farmPlanFiled`, `newStorage`, `promotionalRateOffered`, `downPaymentPct`, `guaranteePct`, `premiumRate`, `premiumCents`, `salesClosingDay`, `acreageReportDay`, `premiumDueDay` (grep: 0 hits for each). `tools/registry.ts#fallbackInputSchema` marks these schemas `additionalProperties: false`, so native tool-callers cannot send `consent`/`loanId`/`side` even though handlers read them. Dispatch uses the broader `validationSchemaFor(domain)`, so text callers can — a provider/tool parity gap.
**Fix:** add the missing keys to `COMMON_TOOL_ARG_KEYS` in `src/farmbench/tools/input-schema-fallbacks.ts`, or declare hand-written `inputSchema` on the affected entries in `src/farmbench/tools/registry/finance.ts`, `finance-credit.ts`, `advanced-systems.ts`, `insurance.ts`, `quotes.ts`, `markets.ts`.
**Positive regression:** `exportToolSchemas()` entry for `borrow_operating_line` includes `consent`, and a dispatch with `consent:true` reaches the consent branch. **Negative regression:** a tool whose handler reads a key absent from its exported schema fails a containment check.

## F-03 — Medium — `get_credit_status` under-discloses terms

`src/farmbench/tools/registry/finance.ts#get_credit_status` (result built at `:911-925`) returns a decision, rating, filings and `ignoredArgs`; it does not expose `DEFAULT_PRIME_PCT`, the all-in `creditRateBps`, `borrowingBaseCents`/collateral status, or the next payment/covenant day. Terms are derivable indirectly via `get_lender_status` and `get_upcoming_obligations`.
**Fix:** add `primePct: DEFAULT_PRIME_PCT`, `rateBps: creditRateBps(...)`, `borrowingBaseCents`, `nextDue` (from `upcomingObligationItems`) to the result data in `finance.ts#get_credit_status`.
**Positive:** an agent can read prime/rate/next-due from one status tool. **Negative:** a caller-supplied `primePct` must still be ignored and reported in `ignoredArgs`.

## F-05 — Medium — cited `requestEmergencyMicro` symbol is absent

Prompt cites `src/farmbench/engine/finance.ts#requestEmergencyMicro`; grep returns 0 hits in `src`. The live writer is the `request_emergency_micro` tool (`tools/registry/finance.ts:271-345`) which uses `emergencyMicroLoanDrawCents` + `issueTermLoan`. The engine exposes `emergencyMicroLoanDrawCents`/`emergencyMicroLoanInterestCents` (`credit.ts:313-332`), not a `requestEmergencyMicro` helper.
**Fix:** either update the citation to the tool entry, or extract a named exported `requestEmergencyMicro(state, amountCents, clock)` in `src/farmbench/engine/finance.ts` and call it from the registry handler so the symbol exists with a live caller.
**Positive:** grep finds one exported helper with one registry caller and the 500,000¢ cap holds. **Negative:** requesting >500,000¢ still caps at exactly 500,000¢ and posts once.

## F-09 — Medium — observation deadlines omit loan/covenant days

`src/farmbench/engine/observe-alerts.ts#namedDeadlines:378` pushes contract, insurance, certification, lease, negotiation and non-crop deadlines, but never `OPERATING_LINE_DUE_DAY = 275`, `COVENANT_CHECK_DAY = 306`, option expiry or futures expiry. Term loans do appear in the payable wall (`finance/obligations-night.ts:133`), but the covenant review day is invisible until a breach notice fires.
**Fix:** add `push()` entries in `namedDeadlines` for `loan_due` (from `finance.termLoans`), `line_due` (day 275, enabling `get_lender_status`) and `covenant_check` (day 306, enabling `get_lender_status`).
**Positive:** a day-300 observation lists the day-306 covenant deadline with an enabling tool. **Negative:** a farm with no loans/covenants publishes no phantom deadline.

## F-12 — Medium — `insurance_maintained` covenant is a policy-count proxy

`src/farmbench/engine/lender.ts#covenantInputsFromState:761` sets `insuranceMaintained = (state.insurance?.policies?.length ?? 0) > 0`; it does not verify the policy is active for the crop/asset whose sale is gated.
**Fix:** derive from `policyActive`/`cropClaimReadiness` for the specific insured crop in `covenantInputsFromState`.
**Positive:** a lapsed policy breaches `insurance_maintained`. **Negative:** an active policy on the sold crop does not breach.

## F-13 — Medium — reputation never changes lender credit terms

`reputation.ts#reputationTermsMultiplier` is consumed by `buyer-standing.ts`, `elevator.ts`, `consultation.ts`; `credit.ts#creditRatingFromApplications:403` reads only `programsState.applications` markers. `recordDefaultReputation` is called only from `marketing-contracts.ts` (buyer default), never from `serviceDueTermLoans` or `checkLenderCovenants`.
**Fix:** in `src/farmbench/engine/finance.ts#serviceDueTermLoans` default branch and `src/farmbench/engine/lender.ts#checkLenderCovenants` uncured-default branch, write `applyRatingEvent(rating,'defaulted_loan')` via `withApplications`/`CREDIT_RATING_PREFIX` and call `recordDefaultReputation(state, <lender counterparty>, ...)`.
**Positive:** after a recorded default, `creditRatingFromApplications` is lower and the next `request_credit` gets tighter `rateBps`. **Negative:** a timely repayment leaves rating and reputation unchanged.

## Non-findings (verified absent of defect)

- Duplicate tool registrations: none (`grep name:` unique across registry files; `TOOL_BY_NAME` throws on duplicates).
- Caller-forged price reaching cash: none found in this instrument (`ignoredArgs` on `request_credit`, `request_emergency_micro`, option/futures paths).
- Money mint on rejection: no rejected path posts a ledger entry.
