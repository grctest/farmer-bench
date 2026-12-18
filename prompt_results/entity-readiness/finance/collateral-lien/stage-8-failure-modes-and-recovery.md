# Stage 8 — Failure modes and recovery

Verdict: **Fully functional**.

Persona: seed `1`, standard ruleset/opening, 365 days. Evidence: source-verified.

## What the design says

`lat.md/tool-domains.md#Result codes`: specific, canonical codes with `enablingTool` hints; `lat.md/finance.md`: non-destructive refusal and named recovery paths; the prompt asks for insufficient cash, ineligible collateral, missed notice, covenant breach, caller-forged price, duplicate settlement and blocked sale.

## Complete trace (failure → code → state effect → recovery)

| Failure | Exact source symbol | Code / state on rejection | Recovery (enabling tool) | Class |
|---|---|---|---|---|
| Insufficient cash for payoff | `finance-credit.ts:1066–1081` | `INSUFFICIENT_FUNDS`, unchanged state, `requiredCents`/`shortfallCents` | `borrow_operating_line` | source-verified |
| Ineligible collateral (stored lot without receipt) | `finance-credit.ts:811–828`; `lender.ts#hasWarehouseReceipt:169` | `INELIGIBLE_COLLATERAL`, unchanged state | `record_warehouse_receipt` (registered at `:1362`) | source-verified |
| Unknown/unresolvable collateral id, incl. caller-forged value | `finance-credit.ts:830–845`; `lender.ts#resolveCollateralValueCents:706` | `UNKNOWN_COLLATERAL`, unchanged state; `collateralValueCents` echoed in `ignoredArgs:800–807` | provide a real machine/structure/lot id | source-verified |
| Missing `collateralId` | `finance-credit.ts:791,908,1008` | `VALIDATION_ERROR`, unchanged state | supply `collateralId`/`collateral_id` | source-verified |
| Release before payoff | `finance-credit.ts:930–940` | `PAYOFF_REQUIRED`, unchanged state | `pay_off_lien` | source-verified |
| Release of unpledged id | `finance-credit.ts:916–927` | `NOT_PLEDGED`, unchanged state | `pledge_collateral` | source-verified |
| Missed notice / uncured covenant breach | `lender.ts#checkLenderCovenants:1129–1250` | waiver fee once, `cureByDay 313`, then `COVENANT_DEFAULT` notice + rating/reputation hit | cure by filing/consent; appeal path where applicable | source-verified |
| Caller-forged rate/rating/price at read | `finance.ts:1516–1521,1601–1612`; `get_credit_status:1360–1378` | value ignored or confined to `whatIf` with `basis: hypothetical` | read `recorded`/authoritative fields | source-verified |
| Caller-forged guarantee/pricing inputs | `lender.ts#guaranteePricingCents:1344–1370` | `RangeError` → `VALIDATION_ERROR` (`finance.ts:1640–1645`) | supply bounded `(0,1]` share, finite non-negative rate | source-verified |
| Duplicate settlement (payoff/release/pledge) | `finance-credit.ts:1028–1037`; `lender.ts#recordLienPayoff:697`, `#recordCollateralPledge:637`, `#recordLienRelease:794` | `alreadyPaid: true` / idempotent no-op; no second posting | n/a — already settled | source-verified |
| Blocked sale of pledged asset | stage 3 enumeration; representative `structures.ts:234–243`, `machinery.ts:1493–1502`, `market-channels.ts:818–824` | `SALE_REQUIRES_LIEN_RELEASE`, unchanged state, `pay_off_lien`/`release_lien` hint | payoff → release → retry sale | source-verified |
| Lien guard with no pledge | `lender.ts#pledgedSaleAllowed:945–957` | `{ allowed: true }` — unpledged lot never blocked | n/a | source-verified |

## Complete trace notes

- All listed rejection branches return `state` unchanged (verified in `structures.ts:236`, `machinery.ts:1495`, `finance-credit.ts:793/819/834/909/917/932/948/1009/1029/1067`). No cash is minted on a rejection: the only money movement in the lien loop is `pay_off_lien`'s balanced debit `operating_loan`/credit `cash` (`finance-credit.ts:1083–1099`) and the covenant waiver fee debit `professional_fees`/credit `cash` (`lender.ts:1157–1173`).
- `ledger.ts#postLedgerEntry:150` refuses unbalanced postings; `finance.cashCents` is re-derived from `accountBalanceCents` after each posting, so a partial/failed posting cannot leave cash floating.
- Duplicate payoff is guarded by `hasLienPayoff` (`lender.ts:689`) and the handler's `alreadyPaid` branch; duplicate release by `hasLienRelease`; `recordLienRelease` also clears a stale collateral-sale marker (`lender.ts:807–811`).
- Result codes are registered: `SALE_REQUIRES_LIEN_RELEASE` in `tool-codes.ts:388` and `core/errors.ts:45`; `INELIGIBLE_COLLATERAL`, `UNKNOWN_COLLATERAL`, `NOT_PLEDGED`, `PAYOFF_REQUIRED`, `INSUFFICIENT_FUNDS` resolve on the same taxonomy.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Every enumerated failure returns a specific code and unchanged state | table above | source-verified | pass |
| Rejection paths never mint cash | `finance-credit.ts:1066`, `lender.ts:1157`, `ledger.ts#postLedgerEntry:150` | source-verified | pass |
| Recovery tools are registered and validated | `finance-credit.ts:781,898,998,1362`; `observe.ts:3971–3972` | source-verified | pass |
| Duplicate settlement is impossible | `lender.ts#hasLienPayoff:689`, `#hasLienRelease:819`, `#recordCollateralPledge:637` | source-verified | pass |

## Findings in this stage

None. (The `request_credit` pending-pledge gap, F-03, is an *eligibility* bypass that creates a self-inflicted lien block rather than a destructive rejection; it is recorded in stage 2.)
