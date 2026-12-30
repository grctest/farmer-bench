# Stage 10 — Settlement, ledger and NAV

**Stage verdict:** Partially functional (source-verified; not runtime-probed).

Every dealer cash movement is a balanced ledger posting through
`postLedgerEntry`/`applyEffects`: the purchase debits `equipment` and credits
`cash` (with the loan proceeds posted separately by `issueTermLoan`), repairs
post the labour to cash/repairs and the parts to inventory, the failed auction
fee posts once, and cancellation reverses both the asset and the loan legs.
`accrueTermLoanInterest` capitalises daily interest on the Night finance pass.
`scoreFarmRun` values the acquired machine via `resaleValueCents` and subtracts
the term-loan balance as debt, so the loan liability and the machine asset both
reach NAV. Machine and term-loan state survive `runTick` and the year boundary.
The only leak is a stale `tax_basis` marker (EQD-05); no second path recharges an
order.

## Evidence matrix

| Gate | Public tool/action and exact schema | Registration and availability predicate | Handler | Engine mutation / persisted state | Observation / alert | Ledger / NAV | Exact source symbols | Evidence |
|---|---|---|---|---|---|---|---|---|
| Purchase posts once | `buy_machine` | Phase `M/A/E`; cash/financing checks | `applyEffects(fundedState, [{type:'post', memo:'Equipment purchase ...', entries: equipment debit / cash credit}])`; if financed, `issueTermLoan` first posts cash debit / term_loan credit | `state.machinery.machines` + `state.finance.termLoans` + ledger | `financing`, `dealerQuote`, `ignoredArgs`; audit `other_income`/`equipment_disposal_loss` on later sale | Cash and NAV reflect the entry in the same tick; `postLedgerEntry` asserts balance | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`; `src/farmbench/engine/effects.ts#applyEffects`; `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified |
| Financing and interest | `buy_machine financed: true`; Night finance pass | Phase `M/A/E`; approved non-D rating | `dealerFinancingTerms` → `issueTermLoan` (balance, 1,095-day due date); `interestAccrualNight` calls `accrueTermLoanInterest` nightly; `serviceDueTermLoans` settles at maturity | Term loan persists; daily interest increases `balanceCents` and debits `interest`/credits `term_loan` | `financing.rateBps`, `dueYearIndex/Day`; `NOTICE-CREDIT-*` only for request_credit | Interest accrues once per Night; loan balance is debt in NAV | `src/farmbench/engine/finance.ts#issueTermLoan`, `#accrueTermLoanInterest`; `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight`; `src/farmbench/engine/finance/obligations-night.ts` | source-verified |
| Repair posts from one quote | `repair_machine` | Phase `M/A/E`; cash/parts/skill gates | `machineRepairQuote` prices `labourCents` + `partsCents`; `postOnceKeyedLedgerEntry`/once key `repairLedgerOnceKey`; retry returns `ALREADY_SETTLED` | `repairMachine` condition write; `readyTick`; `repairResumeWorkOrderIds`; inventory part consumed | `repairQuote` record; `REPAIR_ALREADY_PENDING` | `repairs` debit/cash credit for labour, `inventory` credit for parts; no second post | `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`; `src/farmbench/engine/machinery.ts#machineRepairQuote`; `src/farmbench/engine/ledger.ts#repairLedgerOnceKey`, `#postOnceKeyedLedgerEntry` | source-verified |
| Auction settlement posts once | `settle_machine_auction`; failed-sale fee | Phase `M/A/E`; listing status gate | Sale removes machine, posts net proceeds and gain/loss; a failed reserve posts the fee once under `auction-failed-fee:<listingId>` | `machineAuctions` status; `relistCostCents` | `MACHINE_AUCTION_SOLD` / `MACHINE_AUCTION_UNSOLD`; `dealerMarketContext` | Balanced posting; proceeds are net of 3% + transport | `src/farmbench/tools/registry/machinery-auction.ts#auctionToolEntries`; `src/farmbench/engine/machinery.ts#auctionSettlement` | source-verified |
| Cancellation reversal | `cancel_machine_order` | Phase `M/A/E`; not bound | Reverses loan principal/interest and asset/cash legs; removes machine and loan | Machine/loan removed; ledger balanced | `cancelled: true`, reversed amounts | Net cash back to pre-order; loan cleared | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` | source-verified |
| NAV and scoring | `scoreFarmRun` on terminal state | Any terminal state | `collectRawSums` adds `machine.resaleValueCents` and subtracts all non-land-mortgage `termLoans` balances | Machine and loan state persisted | `machinery` and `debt` components in NAV | Machine counted once; loan liability counted | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#collectRawSums` | source-verified |
| Tax basis | n/a side effect | n/a | `buyMachine` calls `recordPurchaseBasis(state, machineId, costCents)` into `programsState.funds`; `cancel_machine_order`/`sell_machine` do not clear it | `tax_basis:<machineId>` persists after the machine leaves | not surfaced | `recordedPurchaseBasisCents` stays inflated | `src/farmbench/engine/equipment-acquisition.ts#buyMachine`; `src/farmbench/engine/tax.ts#recordPurchaseBasis`, `#recordedPurchaseBasisCents` | source-verified |
| Durability | `runTick` | Canonical 16-system order | Clock advances; machinery Night pass writes delivery notices; finance Night pass accrues interest | State persisted across ticks and year boundary; `runTick` runs `assertSummaryInvariants` each tick and the full hub on Night | `MACHINE_DELIVERED`; `assertStateInvariants` | Same | `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/machinery-system.ts#createMachinerySystem`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified |

## Trace

1. `buy_machine` computes the charge, applies one balanced ledger post via
   `applyEffects` → `postLedgerEntry`, and, if financed, first issues a term
   loan that credits cash and subsequently posts the purchase debit. The asset
   is recorded with its resale basis and tax basis.
2. Night `interestAccrualNight` accrues daily interest (`balance × bps /
   36500`), capitalising it to the loan.
3. `scoreFarmRun` adds every machine's `resaleValueCents` to NAV and subtracts
   every non-land-mortgage term loan; a machine sold through an auction posts
   disposal gain/loss.
4. `cancel_machine_order` reverses the exact principal/interest/asset legs and
   removes the loan and machine; no second path can recharge the order
   (`DUPLICATE_EQUIPMENT`/once keys).
5. `runTick` persists state across phases and the year boundary; the full
   invariant hub runs on Night and summary invariants on every tick.

## Defects touching this stage

- **EQD-05 (Low):** the `tax_basis:<machineId>` marker is not cleared by
  cancellation or sale.
- **EQD-03 (Low):** the advertised idempotent replay is dead, but duplicate
  orders are still refused before any posting.

## Evidence class

`source-verified`. The existing ED-06 test for cancel reversal is
`committed-artifact`; not executed.

