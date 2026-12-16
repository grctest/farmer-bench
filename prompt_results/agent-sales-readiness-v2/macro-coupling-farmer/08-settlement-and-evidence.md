# Stage 8 — Settlement and evidence

**Question:** does a fixed-seed 365-day year show the adjusted cost landing in
cash, receivables, NAV or buyer standing, or is the coupling cosmetic?

## What the source shows

- `placeInputOrder` posts the adjusted cost through the ledger (cash debit,
  inventory/expense credit) and updates `finance.cashCents`, so the coupled
  price changes cash and NAV.
- Fuel purchases and machinery fuel quotes read the same diesel coupling, so
  the effect reaches operating cost as well as input inventory.
- The corn close moves on the seeded `markets` stream, so for a fixed seed the
  commodity move and thus the adjusted quote are reproducible day by day.
- There is no committed `--seed 1` artifact isolating a macro-coupled order.
  No targeted probe was indispensable, so none was run.

## Verdict

**Works, evidence gap.** The commodity leg is real settlement; the energy leg
is cosmetic (always zero). A committed probe and a calibration band are missing.

## Evidence

Source-verified: `engine/input-market.ts#placeInputOrder`,
`engine/machinery.ts#dieselQuoteCentsPerL`,
`engine/markets.ts#stepMarketPrices`. Committed-artifact:
`lat.md/marketing-channels.md` "Input market quote derivation". Runtime-probed: none.
