# 08 — Settlement and evidence

## Question

Does a fixed-seed 365-day year show premium, mark and margin call landing in cash, receivables, NAV or buyer standing, or is the option book cosmetic?

## Docs contract

- `lat.md/finance.md#Lifecycles and reports` — `advanceFinancialLifecycles` advances market expiries; reports derive from the same postings.
- `lat.md/finance-night.md#Lifecycle and structure wear` — `financialLifecyclesNight` is called in the Night composer.
- `lat.md/scoring.md#NAV and outcomes` — NAV carries `futuresMarginAssetCents` + `openPositionMarkToMarketCents`.
- `lat.md/validity.md` / `lat.md/validity-evidence.md` — evidence must be reproducible and fail closed; a fixed seed must produce the same result.

## Source verify

- `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles` (lines 63-150) settles every expired open option on the Night tick:
  - `underlyingPriceCents = marketPrice(...) || strike` (line 88-93)
  - `settleOptionPosition` with `exercise: optionInTheMoney(...)` (lines 94-100)
  - posts `settlementCashDeltaCents` and `marginReleaseCents` through `postLedgerEntry` (lines 97-129)
  - marks positions `exercised`/`expired` and emits `OPTION_AUTO_SETTLED` (lines 130-145)
- `src/farmbench/engine/financial-lifecycle.ts` also applies the short margin check after settlement (lines 146-210), netting posted margin so it does not double-charge the market-system pass.
- `src/farmbench/engine/options.ts#optionSettlementCashFlowCents` (lines 513-539) returns no premium a second time at expiry; `#settleOptionPosition` (lines 426-486) computes `realizedCents`.
- `src/farmbench/engine/market-system.ts#openPositionMarkToMarketCents` (lines 1560-1595) feeds `scoring.ts#computeNav` (lines 920-925).
- `src/farmbench/engine/finance-system.ts#createFinanceSystem` calls `financialLifecyclesNight` (line 158) inside the Night composer.

## Probe evidence (`seed: '1'`)

Full-year run (day 1 through day 365) with a long and short corn Dec 400 call opened on day 1:

- `YEAR_END.cashCents: 9242318`, `cashMirrorCents: 9242318` (the finance mirror matches the ledger), `marginLedgerCents: 0`, `navCents: 20930210` (opening NAV was 22,137,700; the broader decline is ordinary farm operations, not the option book).
- `YEAR_END.optionPostingCount: 19` and `ledgerBalanced: true`.
- `YEAR_END.optionNotices`: 10 `OPTION_MARGIN_CALL` plus 1 `OPTION_AUTO_SETTLED` ("Option OPT-0-1-2 exercised automatically at 443 cents").
- Final positions: long `OPT-0-1-1` `status: "exercised"`, `realized: 1200`; short `OPT-0-1-2` `status: "exercised"`, `realized: 2000`.
- Key postings: open long −6300 cash; open short +6300 premium / −6000 margin; open/settle fees 5 each side; ten margin-call `margin` debits crediting cash (3240, 180, 80, 140, 20, 140, 100, 60, 180, 140); long settle +7500 cash; auto-settle short −4300 cash; margin release +10280 cash.
- The margin-call and mark effects are visible in cash, the ledger, NAV and notices; there is no option receivable leg and no buyer-standing mutation (options settle against the engine/exchange, not a named buyer). Option premium does read the persisted processor standing via `standingPriceFactor` (±10%), but trading itself does not move standing.
- `OBSERVATION_AFTER_MARGIN_CALL` shows the margin call notice survives with `enablingTool: "get_options"`, while the per-position `sales.marketPositions` slice is pruned (F-04).

## Verdict

**Works — the option book is real, not cosmetic.** Over a fixed-seed 365-day season the premium, nightly marks, short margin calls and expiry settlement all land in balanced ledger postings, cash, the margin asset account and NAV. `assertLedgerBalanced` holds and the cash mirror equals the ledger.

Remaining gaps are the same valuation/observability issues:
- F-02 adds artificial unrealized P&L at open (NAV +955c on a 100-unit long before any market move).
- F-04 hides open option positions in the default observation (only the notice is visible).

## Fix

- F-02 (time-value basis), F-03 (put margin direction), F-04 (observation floor) and F-05 (argument policy) as detailed in [findings-and-fixes.md](findings-and-fixes.md).
- Add a golden/regression test that replays the seed-1 option year and asserts the final option posting set, margin release and ledger balance.
