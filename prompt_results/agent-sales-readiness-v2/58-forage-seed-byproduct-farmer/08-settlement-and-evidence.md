# Settlement and evidence

## Scope

Does a fixed-seed 365-day year show the value actually landing in cash,
receivables, NAV or buyer standing, or is the mechanic cosmetic?

## Evidence gathered (fixed seed 1, bounded probe)

- Day 0 → day 5: `manage_forage test` → `end_phase wake_in_days 4` resolved the
  RFV and revalued the lot (12→11¢/kg); `sell_forage` settled 100 kg for 1100¢
  into `cash` / `crop_sales`. Cash, the inventory book value and the ledger all
  moved consistently (see [07-settlement-ticket.md](07-settlement-ticket.md)).
  This is a real cash effect, not a notice.
- A bounded 30-day sleep was attempted; a single **5-day sleep took ~29.8 s**
  (≈6 s/day on this container), so a full 365-day loop is ~36 minutes and was
  not run inside the audit budget. **This is a blocker for the 365-day claim.**

## What is verified vs. not

- Verified (`runtime-probed`): RFV → lot revaluation → engine quote → cash /
  `crop_sales` posting; storage debit; caller price rejection; seed has no
  revenue path; byproduct sale via `sell_bulk_lot`.
- Not verified (`blocked`): full-year accumulation of forage value in cash, NAV
  or buyer standing across 365 days, and any season-long drift of the hay quote.
- No phantom seed revenue was observed; no phantom byproduct revenue was observed
  (the `sell_bulk_lot` path settles real cash).

## Verdict for this stage

**Partially proven.** The single-sale value transfer is real. The 365-day
compounding of forage value is unverified because the simulation tick loop is
too slow to sample a full year in the time allowed (recorded as a blocker / F-7).

## Fix / next step

- Re-run a full 365-day fixed-seed probe out of band, or add a headless fast-forward
  that reports terminal NAV from the same state, so season-level evidence can be
  captured without a 36-minute loop.

