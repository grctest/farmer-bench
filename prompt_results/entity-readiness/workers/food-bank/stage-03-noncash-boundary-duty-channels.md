# Stage 03 - Non-cash boundary, unsellable duty and channel separation (stages 6, 9, 10)

Evidence class: **source-verified**. Runtime not re-probed.
Setup: seed 42, current ruleset, standard diversified farm, 365 days.

## Stage 6 - Payroll analogue: no cash, only standing

**Verdict: fully functional.**

- A product donation posts **no ledger entry at all**: `commitDonation`
  (`registry/community.ts:323-395`) only writes the intake receipt and calls
  `mirrorNeighbourStanding`; the inventory debit is matched by a physical
  transfer out of the farm, not a sale.
- A cash gift posts an **outflow**, never an inflow: `applyCashLedger(state,
  memo, amountCents, 'charity', 'debit')` debits `charity` and credits `cash`
  (`registry/community.ts:127-145,1519-1525`; `charity` is an expense account,
  `engine/ledger.ts:116`). No receivable is created.
- `scoreFarmRun`/NAV treat donated standing as neutral: `environmentalQualityBreakdown`
  subtracts `donationStandingPoints` from each neighbour's standing before
  pricing it (`engine/scoring.ts:663-688`), so a gift cannot book a free NAV
  credit.
- `assertStateInvariants` persists and validates the receipt history
  (`engine/state/invariants-community.ts:71-120`).
- No path turns a donation into cash or a second sale: there is no sale helper
  in the donation handler and no buyer key is created.

## Stage 9 - Specific duty: unsellable but sound produce

**Verdict: fully functional.**

- The outlet accepts sound lots regardless of sale grade: it checks the safety
  gate, not the market grade, so a lot rejected by a spot buyer for grade can
  still be donated when safe (`registry/community.ts:1452-1467`).
- It is not a premium channel: there is no cash, no price and no settlement
  ticket. The standing effect (product +8, capped) is distinct from any sale
  price, and donated standing is NAV-neutral by design.
- Quality-refused fruit/flower lots exit through a costed disposal instead of
  earning standing (`disposeRefusedLotForDonation`,
  `registry/community.ts:222-262`), so a refused lot cannot launder into a
  standing gain.
- The drought-outlet advisory is informational only (`droughtOutletAdvisory`,
  `:1494-1503`).

## Stage 10 - Interaction with sale channels and the false-sale guard

**Verdict: partially functional.**

- Clean separation: `spot_elevator`, `coop_contract` and direct channels address
  buyer ids; the donation outlet addresses neighbour ids and only
  `food_bank`/`town` kinds (`engine/community.ts:94-104`). `counterpartyKind`
  never classifies the food bank as a buyer.
- `buildSettlementTicket` is never invoked by `donate` (no import of
  `elevator.ts` in the donation handler path; the handler builds no ticket and
  the response has no settlement fields).
- A lot cannot be both sold and donated in the same transition because both
  consume inventory; a replay of either is guarded by its own receipt/settlement
  key.
- Gap: a lot reserved for a pending haul or crop-share settlement is not
  protected from donation (FB-M2), so "cannot be both sold and donated" is not
  fully true for a committed lot.
- Note: `trade_with_neighbour` refuses the food bank
  (`TRADE_COUNTERPARTY_KINDS` = `farm`/`beekeeper`, `engine/community.ts:99-102`;
  `INVALID_COUNTERPARTY` at `registry/community.ts:880-895`), so the food bank
  has exactly one outlet: donation. That is coherent with the non-cash
  boundary, but it means the "trade" half of the described surface is absent -
  FB-L1.

## Evidence matrix

| Stage | Tool | Handler | Ledger | NAV | Replay guard | Evidence |
|---|---|---|---|---|---|---|
| 6 | `donate` | `registry/community.ts:1390` | product: none; cash: `charity`/`cash` | donated standing neutralized (`scoring.ts:663-688`) | transfer id | source-verified |
| 9 | `donate` | `:1452-1472` | none for product | neutral | transfer id | source-verified |
| 10 | `donate`, `trade_with_neighbour` | `:1390`, `:875` | none | neutral | settlement/receipt keys | source-verified |
