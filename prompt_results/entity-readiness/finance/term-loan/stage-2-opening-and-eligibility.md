# Stage 2 — Opening and eligibility (term loan)

Verdict: **Fully functional with one finding (TL-B, Medium)**. Claims are **source-verified**; runtime not re-probed.

The opening path is `request_credit` for lender products (equipment term, government direct/ownership/guaranteed, storage facility, dealer, supplier), `request_emergency_micro` for distress draws, and `borrow_operating_line` for the operating line. This stage follows `request_credit` as the term-loan opener.

## Evidence matrix

| Gate | Evidence | Result |
|---|---|---|
| Published eligibility gates checked | `creditProductAvailable` (`credit.ts:779`) rejects rating `D` (`NO_NEW_CREDIT`), missing commercial denial, rating-too-low, `NEW_STORAGE_REQUIRED`, `SUPPLIER_HOLD`; `creditDecision` (`credit.ts:385`) applies the same rules plus filing prerequisites. Called in `request_credit.invoke` at `finance-credit.ts:311-335`. | Pass |
| Capacity / amount bounds | `creditProductCapCents` (`credit.ts:112`) caps the requested amount (`finance-credit.ts:275-276`); `COMMERCIAL_CREDIT_MAX_CENTS` caps approved amount (`:431`); `creditProductAvailable`/`borrowingBaseFromState` feed the operating-line headroom. | Pass |
| Unique id / dates | `uniqueId('CRD-<year>-<day>-<seq>', state.scheduled)` (`finance-credit.ts:445`); monotonic `credit_request_seq` in funds (`:437-444`); loan id `CREDIT-<product>-<scheduledId>` (`:575`). | Pass |
| Charges or credits cash once | Guarantee fee posted once via `guarantee_fee_paid:<scheduledId>` marker (`finance-credit.ts:449-488`); principal cash is credited once at disbursement by `settleDueCreditDisbursements` → `issueTermLoan` (`finance.ts:991`). | Pass |
| Rejected opening posts nothing | `CREDIT_DENIED` branch returns unchanged or denial-marker-only state (`finance-credit.ts:336-379`); `LEAD_TIME_EXCEEDS_HORIZON` returns state before any fee ledger write (`:383-410`); `INSUFFICIENT_FUNDS` on guarantee fee returns state (`:455-470`); registry `DUPLICATE_FINANCING` guard returns state (`finance.ts:338-350`). | Pass |
| Duplicate request guard | `hasPendingCreditDisbursement` (`credit.ts:1014`) plus registry guard (`finance.ts:325`). | Pass |
| Collateral eligibility at open | `pledge_collateral` validates real lot/machine and warehouse receipt (`finance-credit.ts:808-845`). **But** `request_credit`'s `collateralId` only calls `recordPendingPledge` (`lender.ts:651`), which checks non-blank only; the Night disbursement records the pledge with `recordCollateralPledge` (`finance.ts:1000`) without eligibility validation. | **Fail — TL-B** |
| Horizon disclosure | `creditSettlementDay`/`creditLastApplicationDay` (`credit.ts:1046/:1039`) reported in the result; cross-year settlement flag (`finance-credit.ts:569`). | Pass |

## Complete trace

- **Public tool / action / schema**: `request_credit` (`finance` domain, `M/A/E`), `amountCents`/`amount` required alternative (`registry.ts:580`), product validated against `REQUESTABLE_CREDIT_PRODUCTS`.
- **Registration and availability predicate**: single entry in `financeCreditToolEntries` (`finance-credit.ts:170`); no gating predicate; registry duplicate guard (`registry.ts:908`).
- **Handler**: `request_credit.invoke` (`finance-credit.ts:180`); wrapped by `guardedFinanceCreditToolEntries` (`finance.ts:323`) for duplicate financing.
- **Engine mutation**: underwriting (`creditDecision`, `credit.ts:385`), rate derivation (`creditRateBps`, `credit.ts:893`; `guaranteePricingCents`), persisted `credit_<id>_rateBps` funds key and optional `collateral_pledge_pending:` application marker (`finance-credit.ts:500-534`), scheduled `credit_disbursement` item (`:534-544`).
- **Scheduler/Night caller**: `settleDueCreditDisbursements` (`finance.ts:960`) runs inside `interestAccrualNight` (`lending-night.ts:90`) on Night ticks only (`finance-system.ts:140`).
- **Persisted state and invariants**: `state.scheduled` item, `programsState.funds` rate key, `programsState.applications` markers; `assertProgramsState`/`assertStateInvariants` bound markers and scheduled items; `assertFinance` (`invariants.ts:1262`) reconciles the resulting loan with the ledger.
- **Observation/alert**: `get_credit_status` (`finance.ts:1262`) shows pending amount, rate, disbursement day and `nextApplicationDay`; `CREDIT_DISBURSED` notice (`finance.ts:1032`).
- **Ledger/NAV settlement**: guarantee fee `professional_fees`/`cash` (`finance-credit.ts:471`); disbursement `cash`/`term_loan` (`finance.ts:481-490`); NAV `termLoanDebt` (`scoring.ts:829`).
- **Evidence class**: **source-verified**; no runtime probe.

## Finding at this stage

**TL-B (Medium)** — see `findings-and-fixes.md`. `request_credit` accepts a caller `collateralId` and persists `collateral_pledge_pending:<scheduledId>:<collateralId>` via `recordPendingPledge` (`lender.ts:651`), which only rejects blank strings. At Night, `settleDueCreditDisbursements` (`finance.ts:998-1015`) records the pledge with `recordCollateralPledge` (`lender.ts:637`), again only checking non-blank. A non-existent or unreceipted id therefore becomes a permanent phantom pledge/lien marker, unlike the direct `pledge_collateral` path which returns `INELIGIBLE_COLLATERAL`/`UNKNOWN_COLLATERAL`. No cash is minted (the value key resolves null so no headroom), but the rejection/gate is absent and the marker can block a future lot of the same id.
