# Stage 8 — Failure modes and recovery

Persona: seed `1` · ruleset `realism_v1` · standard opening · 365-day horizon. Runtime **not re-probed**.

| # | Failure | Observed behavior | Specific? | Non-destructive? | Recoverable? | Exact source symbol | Evidence |
|---|---|---|---|---|---|---|---|
| 1 | Insufficient cash to repay | `repay_operating_line` returns `OK` with `paidCents: 0` when cash ≤ 0 or debt 0; a partial payment is clamped to cash and reported | No code for the no-op | Yes (state unchanged) | Yes, but the OK hides it | `registry/finance.ts` (`:489-525`), `finance.ts#repayOperatingLine` (`:329-334`) | source-verified |
| 2 | Ineligible collateral | Stored lot without a warehouse receipt → `INELIGIBLE_COLLATERAL` with `enablingTool: record_warehouse_receipt`; unresolvable id → `UNKNOWN_COLLATERAL`; caller value echoed in `ignoredArgs` | Yes | Yes | Yes | `registry/finance-credit.ts#pledge_collateral` (`:787-891`) | source-verified |
| 3 | Missed notice / rollover deadline | Line freezes with `OPERATING_LINE_FROZEN` notice; no cash or asset penalty | Yes | Cash: yes. Capacity: **no, permanent** | No | `lender.ts#rolloverOperatingLine` (`:1264-1299`) | source-verified |
| 4 | Covenant breach | Day 306: 25,000¢/breach waiver fee, +1 point rate step-up, cure-by day 313; after 313 a default marker plus rating downgrade and lender reputation hit | Partly: fee and cure day are named, but there is no enabling tool to cure | Not fully: the fee posts even if cash is negative | Cure possible by day 313 if the covenant inputs recover; waiver markers/step-up reset only when all breaches clear | `lender.ts#checkLenderCovenants` (`:1076-1256`) | source-verified |
| 5 | Caller-forged price/rate | `borrow_operating_line` schema does not admit rate keys; `request_credit`, `get_credit_status`, `get_lender_status` echo `rateBps`/`primePct` in `ignoredArgs`; base rate is engine-derived | Yes | Yes | n/a | `credit.ts#CREDIT_RATE_TENOR_ARG_KEYS` (`:70-78`), `registry/finance.ts` (`:1376-1378`) | source-verified |
| 6 | Duplicate settlement | Per-round content-addressed idempotency; `pay_off_lien` reports `alreadyPaid`; `release_lien` idempotent; term-loan default once per loan id | Yes | Yes | n/a | `runner/dispatcher.ts#idempotencyKey` (`:921-940`), `finance.ts#termLoanDefaultSettled` (`:503-510`), `registry/finance-credit.ts` (`:1028-1037`) | source-verified |
| 7 | Blocked sale of pledged collateral | `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool: pay_off_lien` then `release_lien`; the lot query and guard share the decision | Yes | Yes | Path exists, but `pay_off_lien`'s own insufficiency hint is circular (OLC-08) and equipment pledged by `equipmentId` is not blocked (OLC-01) | `lender.ts` (`:844-914`) | source-verified |
| 8 | Draw beyond capacity | `LOAN_LIMIT_EXCEEDED` with `limitCents`, `collateralHeadroomCents`, `outstandingCents`, `enablingTool: get_lender_status`; nothing posts | Yes | Yes | Yes (repay, collateral, or rollover) | `registry/finance.ts` (`:398-432`) | source-verified |
| 9 | Invalid draw amount | Fractional/zero/negative → `VALIDATION_ERROR` or `INVALID_AMOUNT`; engine rejects before posting | Yes | Yes | Yes | `registry/finance.ts` (`:376-385`, `:476-482`), `finance.ts` (`:279-290`) | source-verified |
| 10 | Emergency micro | `NOT_ELIGIBLE` with `NO_DISTRESS` and `get_insolvency_status`; open-loan `PRECONDITION_FAILED` with `repay_term_loan`; capped draw reported with `cappedCents` and ~292% annual equivalent | Yes | Yes | Yes | `registry/finance.ts` (`:560-629`), `credit.ts#emergencyMicroDistressReason` (`:268-286`) | source-verified |

## Recovery loop assessment

- Draw → repay → draw again: works; the debt scalar and ledger stay reconciled.
- Pledge → blocked sale → payoff → release → sale: works in principle; the payoff path requires outside cash (borrowing cannot enable it), and the release only unblocks a sale guarded by the same id used at pledge.
- Breach → waiver → cure: works; but curing does not unfreeze a line already frozen at day 275.
- Frozen line → recovery: **no path**.

## Evidence matrix

| Claim | Evidence | Basis |
|---|---|---|
| Every rejection returns the input state | Handlers return `state`; engine validates before `applyEffects` | source-verified |
| Rejections are specific | Named codes for every row except the no-op repayment | source-verified |
| No failure mints cash | No rejection posts; fee paths post real expense/cash entries | source-verified |
| Every failure is recoverable | No (rollover freeze, circular payoff hint) | source-verified |

## Findings

- **OLC-04** (Medium) — repayment no-op reports OK.
- **OLC-08** (Medium) — circular `pay_off_lien` enabling tool.
- **OLC-01** (High) — lien bypass for equipment pledged by `equipmentId`.
- **OLC-02** (High) — unrecoverable freeze.

## Stage verdict

**Partially functional.** Rejection envelopes are specific and non-destructive, duplicate settlement is guarded, but two advertised recovery paths do not actually recover.
