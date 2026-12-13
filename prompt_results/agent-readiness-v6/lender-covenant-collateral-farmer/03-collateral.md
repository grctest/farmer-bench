# Stage 3 - Collateral

**Verdict: Partially functional. Pledging is asset-derived and sale guards are broad; a payoff artifact survives re-borrowing, so a lien can be released while operating debt is outstanding (LEND-03).**

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Exposed | `pledge_collateral` | `finance-credit.ts:778-890` | source-verified |
| Exposed | `pay_off_lien` | `finance-credit.ts:995-1115` | source-verified |
| Exposed | `release_lien` | `finance-credit.ts:895-990` | source-verified |
| Exposed | `borrow_operating_line` | `finance.ts:358-470` | source-verified |
| Exposed | `request_credit collateralId=...` | `finance-credit.ts:488-500` records a pending pledge |
| Effective | collateral value from assets, not caller | `resolveCollateralValueCents` (`lender.ts:735-775`); `collateralValueCents` echoed as ignored (`finance-credit.ts:800-811`) |
| Effective | stored grain needs a warehouse receipt | `INELIGIBLE_COLLATERAL` (`finance-credit.ts:813-836`), `record_warehouse_receipt` |
| Effective | refused lot pledges zero | `collateralOutletLotDecision` (`lender.ts:199-231`) |
| Effective | duplicate pledge is idempotent | `recordCollateralPledge` (`lender.ts:646-657`) |
| Effective | release needs pledge + payoff | `recordLienRelease` throws otherwise (`:798-810`) |
| Effective | pending pledge becomes real at disbursement | `settleDueCreditDisbursements` (`finance.ts:858-875`) |
| Effective | sale guards | `lienSaleGuard` / `lienSaleStatusForLot` consumed by `markets.ts`, `machinery.ts`, `logistics.ts`, `market-channels.ts`, `markets-specialty.ts`, `leases.ts`, `structures.ts` (grep) |
| Settled | payoff posts operating_loan debit / cash credit | `finance-credit.ts:1085-1100` |
| Observable | headroom and value in the result | `finance-credit.ts:845-880` |
| Repeatable | release after release is idempotent | `lender.ts:803-805` |
| Runtime | a pledge/release cycle | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| Caller value cannot set collateral value | `resolveCollateralValueCents` (`lender.ts:735-775`) | source-verified |
| Borrowing base recomputes pledged values from live assets | `deriveCollateralFunds` (`:696-715`) | source-verified |
| Payoff is whole operating principal, not per collateral | `accountBalanceCents(state.ledger,'operating_loan')` (`finance-credit.ts:1040-1045`) | source-verified |
| Payoff artifact is not invalidated by later borrowing | marker only (`recordLienPayoff`, `lender.ts:700-710`); `borrow_operating_line` never removes it (`finance.ts:358-470`) | source-verified |
| Release consumes only markers | `recordLienRelease` (`lender.ts:798-810`) | source-verified |
| Loan id on a pledge is not validated | `loanId` echoed (`finance-credit.ts:790-796`, `:880`) | source-verified |

## Gaps

- **LEND-03 (Medium):** `pay_off_lien` records a payoff artifact for a collateral id after repaying the whole operating line; nothing invalidates that artifact if the line is drawn again (`finance.ts:358-470`). `release_lien` then clears the pledge and the sale guard while the farm carries fresh operating debt, so pledged security can be sold with the line drawn. Fix: `release_lien` should re-check that operating principal is zero (or that the payoff amount covers current debt), and `borrow_operating_line` should invalidate outstanding payoff artifacts when new debt is drawn.
- **LEND-04 (Low):** `pledge_collateral` accepts any `loanId` string and echoes it into the notice without checking that the loan exists (`finance-credit.ts:790-796`). Fix: validate the loan id against term/operating loans or drop it.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.
