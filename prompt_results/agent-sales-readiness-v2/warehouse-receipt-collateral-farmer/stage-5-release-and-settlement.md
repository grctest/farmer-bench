# Stage 5 — Release and settlement

**Question.** Does a posted payoff authorise release, after which exactly one sale settles cash and the NAV bucket changes accordingly?

**Verdict: PARTIAL.** The payoff → release → sale sequence exists and one sale consumes one lot exactly once. But the payoff is not tied to the debt the pledge secures, the release is reversible, and the collateral does not reach recovery priority at the terminal settlement even though the scoring docs say liens change it.

## What works

- `pay_off_lien` posts a real ledger entry for the operating-line principal (`operating_loan` debit, `cash` credit) and records `lender_payoff:<id>` (`src/farmbench/tools/registry/finance-credit.ts`, `pay_off_lien`, lines 1083-1121; `src/farmbench/engine/lender.ts#recordLienPayoff`).
- `release_lien` refuses without a pledge (`NOT_PLEDGED`) and without a payoff (`PAYOFF_REQUIRED`, `enablingTool: pay_off_lien`), then records `lien_release:<id>` (`finance-credit.ts`, `release_lien`, lines 916-990; `lender.ts#recordLienRelease`).
- A sale of the released lot settles once: `sellSpotLot` consumes the lot through `consumeInventoryQuantity` (`src/farmbench/engine/markets.ts#sellSpotLot`, line 1053; `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`), posts cash/crop-sales and updates `finance.cashCents`; a second sale of the same quantity fails on insufficient inventory. Dispatcher idempotency keys prevent an identical retry from settling twice (`src/farmbench/runner/dispatcher.ts#invokeToolCore`).
- NAV is intentionally lien-agnostic: `computeNav` values inventory at `lot.valueCents` (`src/farmbench/engine/scoring.ts#collectRawSums`, lines 771-779), so pledging or releasing changes no NAV bucket; only the sale moves value from inventory to cash. This matches `lat.md/scoring.md#NAV and outcomes` (LC-16).

## What is broken or missing for an AI agent

1. **Payoff is not bound to the secured debt.** `pay_off_lien` pays `accountBalanceCents(state.ledger,'operating_loan')` only (`finance-credit.ts`, line 1042). Term loans that the same pledge may secure are untouched, and the pledge persists no loan id (`loanId` is only a notice label, line 876/889). An equipment/storage term loan secured by a pledge can therefore be "paid off" and released by paying an unrelated operating line.
2. **A zero operating balance produces a free payoff artifact.** If `operating_loan` is zero, `pay_off_lien` records `lender_payoff:<id>` and returns `OK` with `payoffCents: 0` (`finance-credit.ts`, lines 1047-1064). Combined with an existing pledge, `release_lien` then succeeds for free while any term-loan debt remains outstanding.
3. **Release is reversible and the payoff is reusable.** A second `release_lien` removes the release marker (`lender.ts#recordLienRelease`, lines 812-814) and restores pledge headroom through `deriveCollateralFunds`; a new `pledge_collateral` on the same id can then be released again for free because `hasLienPayoff` still holds. Evidence chain: `pledge_collateral` → `deriveCollateralFunds` → `borrow_operating_line` (headroom); `release_lien` → `recordLienRelease`.
4. **The payoff marker is never invalidated by new debt.** After a payoff/release, a fresh `borrow_operating_line` can reuse the pledge headroom before the release is recorded, or a new pledge can be released on the old payoff (item 3).
5. **Terminal settlement does not honour liens.** `src/farmbench/engine/fsa.ts#insolvencyRecovery` takes debt, assets and a recovery map; it has no lien/pledge input and simply discharges debt in a fixed asset order (cash, equipment, land, livestock, inventory). Pledged inventory is pooled with all inventory. `lat.md/scoring.md#NAV and outcomes` claims liens change recovery priority through this function; the code does not implement that. `src/farmbench/season/attempt.ts#terminalSettlementPosting` only posts the payout on the forced basis.
6. **No cleanup of the release/payoff pair after sale.** When the released lot is sold, `warehouse_receipt:`, `collateral_pledge:`, `lender_payoff:` and `lien_release:` markers all remain in `applications` forever. There is no invariant requiring them to resolve to live assets (`src/farmbench/engine/state/invariants-extra.ts#assertProgramsState`), so a stale pair can only be detected by reading `get_lender_status`.

## How to fix it

- Bind the pledge to its debt: persist `collateral_loan:<collateralId>:<loanId>` (from `pledge_collateral` and `request_credit`) and make `pay_off_lien` settle that loan's balance (operating or term), refusing when it is not the bound loan.
- Refuse a zero-payoff artifact when the collateral has any outstanding secured debt, or when no operating-line debt exists: return `NOTHING_TO_PAY_OFF` instead of writing `lender_payoff:` (`finance-credit.ts`, `pay_off_lien`, lines 1047-1064).
- Make `recordLienRelease` idempotent (never remove a release) and clear/refuse stale `lender_payoff:` on a new pledge (`lender.ts#recordCollateralPledge`/`#recordLienRelease`).
- Feed lien data into `fsa.ts#insolvencyRecovery` (secured claims first, or a `securedCreditorsCents` bucket) or correct `lat.md/scoring.md` so the documented recovery claim matches the code.
- Add the pledge/receipt/release consistency invariant to `invariants-extra.ts#assertProgramsState`, and retire markers when the collateral is sold or released.
