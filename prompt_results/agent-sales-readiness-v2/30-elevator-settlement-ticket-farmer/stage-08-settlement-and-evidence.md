# Stage 8 - Settlement and evidence

**Question:** does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## What works (source-verified)

- **Cash.** Settlement posts real cash through `sellSpotLot` (`src/farmbench/engine/markets.ts:940-1137`) plus separate balanced entries for the cracked/inspection dockage and the queue idle cost (`src/farmbench/tools/registry/logistics.ts:1921-1966`). `finance.cashCents` is reset from the ledger balance afterwards (`logistics.ts:1965`, `:2029`).
- **Receipt.** One persisted `ElevatorSettlementRecord` per ticket (`logistics.ts:2008-2015`; `src/farmbench/engine/elevator.ts:1243-1261`), guarded by a state-derived id and by `assertElevatorSettlements` (`src/farmbench/engine/state/invariants.ts:685-719`). Replays return `ALREADY_SETTLED` with the same state (`logistics.ts:1457-1473`).
- **NAV.** Cash and inventory both feed `computeNav` (`src/farmbench/engine/scoring.ts:1063-1069`; `lat.md/scoring.md`, `NAV and outcomes`). Because a lot settles at the lower of its booked value and the engine quote (`market-sale-paths.ts:674-709`), the sale normally converts inventory into cash at or below book, so NAV does not rise from selling - the intended anti-mint posture. The settlement receipts are also readable from observation (`src/farmbench/engine/observe-views.ts:1483-1486`).
- **Buyer standing.** `recordBuyerSale` runs after settlement (`logistics.ts:1945`; `src/farmbench/engine/buyer-standing.ts:178-185`; `src/farmbench/engine/reputation.ts:264-271`). A blacklisted buyer is refused before pricing (`logistics.ts:1553-1566`; `buyer-standing.ts:163-176`).
- **Determinism.** The inspection draw is stream-addressed by run seed, day and lot (`elevator.ts:821-828`), the ticket id is state-derived (`elevator.ts:1221-1241`), and the delivery booking is consumed so a completed haul is not charged as a missed window (`src/farmbench/engine/crop-haul.ts:675-705`).

## What is broken or missing for an agent

1. **No 365-day evidence for this exact loop (F30-18).** The checked-in reference year is a 365-day scripted run (`docs/reference/scripted-year-baseline.json`: `driver: scripted_farm_year`, `days: 365`, `scenarioSeed: 1`), but its crop sales go through `sell_spot` with `scheduleHaul: true` (`src/farmbench/runner/scripted.ts:829-834`), not `settle_elevator`. The only checked-in `settle_elevator` evidence is the `grade_moisture_settlement` mechanic scenario (`scripted.ts:1199-1201`): `OK`, `targetAccount: cash`, `targetValueFlowCents: 43691`, `ledgerBalanced: true`, `profitCents: -6296` - one synthetic lot placed directly in `elevator` storage, not a booked, hauled, settled loop. The artifact was not re-generated for this audit.
2. **Buyer standing is recorded under a different key than the one that prices the sale (F30-11).** In a ranked hauled lot the destination is a market channel id such as `spot_elevator` (`buyerId` stamped at `crop-haul.ts:673`), and `recordBuyerSale` moves `spot_elevator` (`logistics.ts:1945`); a plain `schedule_delivery` default uses the literal `elevator`. But `spotQuoteForLot`, which is the final anti-mint authority inside `sellSpotLot`, prices against `COUNTERPARTY.elevator` = `'elevator'` (`markets.ts:852-875`, `:1013-1025`; `reputation.ts:18-42`), and `buyerStandingKey` only folds `'elevator-staff'` into `'elevator'` (`buyer-standing.ts:33-37`). The standing that prices the next elevator sale therefore does not move from elevator sales routed through a ranked channel, and the two keys can diverge within one settlement. `rankHaulDestinations` additionally reads the raw delivery `counterpartyStanding` for basis (`logistics.ts:362-391`), a third standing source.
3. **Standing is priced twice on the payable path (F30-03).** See [stage-06-settlement-cents.md](stage-06-settlement-cents.md).
4. **Some ticket lines are cosmetic (F30-08, F30-09).** `handling_fee`, `freight`, `bin_mixing_dockage`, `mycotoxin_dockage` and `queue_idle` never carry a non-zero amount on a successful settle: the first two are posted at haul time, the middle two are never supplied, and a positive queue wait is always rejected as `DELIVERY_DEFERRED` first.
5. **A `sample`-grade lot cannot settle once standing is non-neutral (F30-02).** The fail-closed reconciliation then blocks cash, so the 365-day value does not land for those lots on the elevator path (they can still go through `sell_spot`).

## What a fixed-seed probe would have to show (not run here)

The prompt asks for a `--seed 1` dispatcher probe. This batch forbids running one, so the acceptance criteria are stated instead:

1. Book a same-day delivery, activate and complete a haul, then `settle_elevator` returns `OK` with a persisted receipt.
2. `accountBalanceCents(after,'cash') - accountBalanceCents(before,'cash') === settlementTicket.netCents` (the tool already enforces this).
3. The NAV delta equals the cash delta minus the removed inventory basis (no unexplained NAV jump).
4. `getBuyerStanding` for the destination moves by exactly one sale gain, and the same key is used by the next sale's quote.
5. A second settlement of a `sample`-grade lot after the first sale still returns `OK` (currently expected to fail - the regression that should flip when F30-02 is fixed).
6. A mixed-moisture bin's ticket grade is never better than the segregated grade (currently expected to fail for `heat_damaged`/`smoke_damaged` - F30-01).

## How to fix

- Add the book -> haul -> settle loop to the scripted year (or a dedicated 365-day sales script) and to the reference baseline, so evidence exists for the whole loop.
- Unify the standing key across quote, ranking, block, recording and negotiation (map the elevator channel to `COUNTERPARTY.elevator`, or pass the actual buyer id into `spotQuoteForLot`).
- Apply reputation once, fix the `sample` override, and make the ladder monotone.
- Either make the unused ticket lines real or remove them and correct the docs.

## Evidence

- Source symbols: `sellSpotLot`, `computeNav`, `recordBuyerSale`, `spotQuoteForLot`, `elevatorSettlementTicketId`, `persistElevatorSettlement`.
- Checked-in artifact: `docs/reference/scripted-year-baseline.json` (365 days, `scenarioSeed: 1`, `grade_moisture_settlement` -> `settle_elevator OK`, cash flow 43,691 c, profit -6,296 c). Not re-run; no runtime claim is made from it beyond what it records.
- No dispatcher probe, full test suite or live model provider was run (batch rules). Runtime behaviour is marked **not re-probed**.
