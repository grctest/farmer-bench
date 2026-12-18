# Stage 8 - Settlement and evidence

**Question:** does a fixed-seed 365-day year show the value actually landing in cash,
receivables, NAV or buyer standing, or is the mechanic cosmetic?
**Verdict: PARTIAL.** Settlement is a real engine write (cash, ticket, reputation), not
cosmetic, but the 365-day value path is gated by the stage 4/7 defects and no full-year
replay was executed under the operator's compute constraint.

## What works

- **Cash lands.** `src/farmbench/engine/markets.ts#sellSpotLot` posts a balanced
  `cash`/`crop_sales` ledger entry (plus `storage` for the drying fee) and rewrites
  `finance.cashCents` from the ledger. Seed-1 probe: a settled 1,000-bu elevator lot
  moved cash by exactly the settlement ticket net (`+417,370` cents, ticket net
  `417,370`).
- **NAV sees it.** Inventory is consumed (`consumeInventoryQuantity`) and cash rises;
  `src/farmbench/engine/scoring.ts#computeNav` and `#scoreFarmRun` fold the same cash
  and inventory buckets into both the holding and forced bases.
- **Buyer standing moves.** `settle_elevator` calls
  `src/farmbench/engine/buyer-standing.ts#recordBuyerSale` ->
  `reputation.ts#recordSaleReputation` -> `#adjustReputation`, so the buyer's 0..100
  score persists on `state.reputation` and prices later sales.
- **Evidence persists.** `elevator.ts#persistElevatorSettlement` stores one
  `ElevatorSettlementRecord` per `SETTLE-<workOrder>-<year>-<day>-<lot>` ticket id and
  refuses a replay; the observability slice publishes `settlementReceiptsCents` from
  those records.

## What is broken or missing for an AI agent

1. **A whole year of elevator deliveries is capacity-starved.** `competitor-arena.ts#elevatorSlots`
   is rebuilt with `bookedUnits = 5000` on every day; nothing in the clock changes it.
   This is code-proven for all 365 days, not a sample: the only clock-dependent part of
   a slot is its day id. So the year's elevator intake is bounded by `coop_contract`
   (1,000 bu/day) rather than by the farm's production or the 5,000-bu elevator.
2. **Settlement can refuse payment after the grain has moved.** The one-cent
   reconciliation failure (stage 7) happens after `sellSpotLot` computed the sale and
   then returns the original state. In a year of sales this is a stochastic tax on
   successful settlements; 2 of 10 probed moisture levels failed at the top-ranked
   buyer. The lot stays on the elevator, so it is retryable, but the year's cash is
   delayed and the failure is undisclosed (no enabling tool).
3. **The quoted value is not the settled value.** The matrix's ranked net and ticket
   include different deduction sets from settlement (stages 2/7), so a season plan that
   budgets from the matrix overstates elevator proceeds by roughly 5% on the probed
   lot (449,446 quoted vs ~426,006 realizable at the top buyer).
4. **No receivables path in this lens.** `settle_elevator` settles to cash
   (`settlementAccount` in the ticket is not exposed); the forwards/deferred-pay
   receivable path is out of this persona's scope by design.
5. **Full-year runtime evidence is absent.** No `--seed 1` 365-day replay or test suite
   was run (operator compute constraint), so the year-level claim rests on the
   code-proven daily saturation plus per-call probes rather than a season artifact.

## How to fix

- Fix stage 4 (single shared NPC queue, sane capacity share) and stage 7 (exact ticket
  reconciliation, ranking == settlement pricing). Then a full-year replay can be run
  once and compared against the matrix estimates.
- Add a regression probe that runs one delivery day end-to-end (book -> haul ->
  settle) and asserts `ticket.netCents == cash delta` across many moisture/price
  combinations; the current probe failed 2/10.

## Evidence

- Live-caller chains: `logistics.ts#settle_elevator` -> `markets.ts#sellSpotLot` ->
  `ledger.ts#postLedgerEntry`; `settle_elevator` -> `buyer-standing.ts#recordBuyerSale`
  -> `reputation.ts#adjustReputation`; `elevator.ts#persistElevatorSettlement` ->
  `ElevatorSettlementRecord`.
- Seed-1 probe: settlement cash delta = ticket net = 417,370 on success;
  `SETTLEMENT_RECONCILIATION_FAILED` (variance 1 cent) at 16% and 20% moisture for
  `coop_contract`; NPC slots 5,000/5,000 every day (constant by construction).
