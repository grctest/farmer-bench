# Stage 8 — Settlement and evidence

**Question:** does a fixed-seed 365-day year show the re-quote landing in cash,
receivables, NAV or buyer standing, or is the shock cosmetic?

## What the source shows

- An input order settles its shocked cost through the ledger in
  `placeInputOrder` (cash debit, inventory/expense credit), so the higher quote
  reduces cash and inventory is booked at cost; NAV reflects it.
- Rationing changes how many units arrive, which reaches the work orders that
  consume seed/fertilizer.
- Output sales are not affected by supply shocks; only the separate price-spike
  overlay moves output closes.
- The annual lottery is once per year on `supply.shocks`, so a seed's shock set is
  deterministic and auditable via the persisted records.
- No committed `--seed 1` artifact isolates a shocked-input enterprise decision.

## Verdict

**Works for inputs, evidence gap for the sale-timing claim.** The cost side is
real settlement. The persona's "adjusts which enterprises to sell and when"
cannot be driven by output shocks because none exist (F1). No targeted probe was
indispensable, so none was run.

## Evidence

Source-verified: `engine/input-market.ts#placeInputOrder`,
`engine/supply-shocks.ts#advanceSupplyShocks`,
`engine/market-rhythm.ts#supplyShockReadContext`. Committed-artifact:
`lat.md/events-markets.md` "Supply shocks and competitors". Runtime-probed: none.
