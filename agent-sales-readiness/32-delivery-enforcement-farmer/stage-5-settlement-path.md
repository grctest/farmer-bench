# Stage 5 — Settlement path

The persona needs cash or a receivable to post **only at the delivered ticket**, and asks whether `settle_elevator` is the only settlement route once enforcement is on. Cash posting is real and caller prices do not enter it. However `sell_spot` itself settles a delivered lot directly — `settle_elevator` is an alternative, not the exclusive path — and a no-lot "calculator" branch of `settle_elevator` is a caller-priced no-op. Delayed-payment receivables and NAV are not part of the enforced spot path.

## What works

- **Cash posts at the delivered lot.** `sellSpotLot` (`src/farmbench/engine/markets.ts#sellSpotLot:376-501`) debits cash by net revenue and credits `crop_sales` (`:445-478`), decrements the lot (`:436-444`), and returns a new state (`:485-501`). `sell_spot` uses it for the graded lot (registry `markets.ts:518-538`, `:529-538`), and `settle_elevator` uses it with settlement account `'cash'` (`logistics.ts:858-869`). Probe E: delivered-lot sale `OK`, cash +4,987 cents, `revenue=5000`, `friction=13`.
- **`settle_elevator` ignores caller price for real lots.** `callerPrice` is parsed but the comment says it is "accepted for compatibility but never used here" (`logistics.ts:619-626`); pricing uses `settledLotPriceCents` with `marketPriceCents` and buyer reputation/penalty (`:728-763`), grade dockage and malting/drying/shrink (`:672-857`). [[lat.md/marketing-channels#Elevator and freight]]
- **Buyer reputation is recorded on settlement.** Both paths call `recordSaleReputation` (`registry/markets.ts:539-543`, `logistics.ts:894-898`), which writes `state.reputation.counterparties[id].score` via `adjustReputation` (`src/farmbench/engine/reputation.ts:119-161`). That score feeds the engine quote (`counterpartySalePriceCents`, `market-system.ts:824-832`), so a completed sale measurably changes the next quote. [[lat.md/events-markets#Markets and prices]]
- **Receivables exist as a separate, real settlement account.** `sellSpotLot` accepts `settlementAccount: 'cash' | 'receivables'` (`markets.ts:386,424-428,445`) and `settleDueCollections` collects them (`src/farmbench/engine/marketing-contracts.ts`), but neither spot path opts into receivables — spot is cash-on-delivery.

## What is broken or missing for an AI agent

- **`settle_elevator` is not the only settlement path.** With enforcement on, `sell_spot` already settles a delivered lot to cash (`:518-538`), skipping `settle_elevator`'s inspection, malting and dockage logic. The two routes price the same lot differently: `sell_spot` uses `counterpartySalePriceCents` (`:201-210`) while `settle_elevator` uses `marketPrice + buyerPremium` (`logistics.ts:624-626`). A delivered sale's proceeds depend on which tool the agent happened to call.
- **No-lot `settle_elevator` is a no-op that honours caller price.** With no `lotId`, it returns `{ settlementCents: quantityBu*priceCentsPerBu - discounts, calculator: true }` and returns the input state unchanged (`logistics.ts:566-577`). Probe F: `priceCentsPerBu=999999 → settlementCents=9999990, calculator:true`, cash/ledger unchanged. An agent can be fooled into thinking a sale settled.
- **Buyer "standing" from delivery misses never reaches this sale's price.** `applyDeliveryWindowMisses` writes `extendedSystems.marketSalePaths.counterpartyStanding[dest]` (`market-system.ts:568-635`), and `sell_spot` adjusts the same store on a missed window (`registry/markets.ts:610-653`), but the enforced quote reads `state.reputation` (`reputation.ts:95-100`), a different store. Probe E shows no `buyerStanding` in a clean delivered sale; a delivery miss does not lower the enforced sale's cash. [[lat.md/agent-readiness]]
- **No NAV effect specific to delivery.** Scoring's `deferredSaleClawbackCents` (`src/farmbench/engine/scoring.ts:801-818`) writes down *deferred* receivables, but a spot sale posts cash immediately, so enforcement has no NAV line item of its own. [[lat.md/validity]]

## How to fix

- Route both enforced paths through one settlement helper (e.g. `sellSpotLot` inside `settle_elevator` already; make `sell_spot` call `settle_elevator` or share the `settledLotPriceCents` parameters) so a delivered lot has one price regardless of entry tool.
- Remove the no-lot calculator branch (`logistics.ts:566-577`) or mark it `advisory: true` with an explicit `noLedgerEntry: true` flag so agents do not mistake it for settlement.
- Unify buyer standing: have `counterpartySalePriceCents` read `extendedSystems.marketSalePaths.counterpartyStanding` (or have `applyDeliveryWindowMisses` call `adjustReputation`) so a missed delivery window changes the enforced quote, and publish `buyerStanding` in `sell_spot` result data always under enforcement.

## Evidence

Source-verified: `markets.ts#sellSpotLot:376-501` (cash ledger `:445-478`); `registry/markets.ts:201-210,518-543,610-704`; `logistics.ts:566-577,619-626,728-763,858-898`; `reputation.ts:95-100,119-161`; `market-system.ts:568-635,819-833`; `scoring.ts:801-818`. Seed-1 probes: E (`OK`, cash +4,987, `deliveredLotId=L-P3`), F (`calculator:true`, `settlementCents=9999990`, cash unchanged). Component test `tests/unit/engine/physical-delivery-hauling.test.ts:50-105,213-264` (standing write). Runtime caveat: Info F-07 (intermittent EIO).
