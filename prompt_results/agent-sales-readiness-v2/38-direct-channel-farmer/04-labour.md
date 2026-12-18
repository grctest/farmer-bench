# Stage 4 - Labour

**Question:** is `directLabourCostCents` deducted as a real cost of packing and delivery?

**Verdict: yes, it is real cash - with a serious unit-calibration gap.** The helper is called on
both sale branches, the cost is posted to the ledger, and the cash balance falls by exactly that
amount. But it is charged per *declared sale unit* with one rate for every crop, so on
pound-denominated channels labour dwarfs the premium.

## What works

- `labourCents = directLabourCostCents(channel.labour_minutes_per_unit ?? 0, quantity)`
  (`src/farmbench/tools/registry/market-channels.ts`, lines 1245-1246 for crops, 980-981 for
  animal products) with `DIRECT_LABOUR_CENTS_PER_HOUR = 1_800`
  (`src/farmbench/engine/direct-channels.ts`, lines 7 and 124-139).
- The cost is a balanced posting (`labor` debit / `cash` credit) followed by a cash recompute
  from the ledger (lines 1280-1306; animal branch 1065-1091).
- Insufficient cash refuses before the sale (`INSUFFICIENT_FUNDS` with
  `enablingTool: borrow_operating_line`, lines 1247-1257 / 982-992).
- **runtime-probed (`_probe-seed1-dispatcher.ts`, seed 1):** 500 bu corn at 1.5 min/bu cost
  22,500 c = 500 x 1.5 / 60 x 1,800. Cash after = 10,000,000 + 255,500 - 22,500 = 10,233,000,
  exactly the revenue minus labour.

## What is broken

1. **Labour is per channel unit with no unit normalization, so lb-denominated channels are
   loss-making.** `markets.json` gives `direct_csa` `labour_minutes_per_unit: 1.5` and
   `unit_by_crop: { sunflower: "lb" }` (lines 75-99). One pound therefore costs
   `1.5/60 x 1,800 = 45 c` of labour, while the 22% premium on a 25 c/lb base is
   `2.75 c/lb` at standing 50 and `5.5 c/lb` at standing 100.
   **runtime-probed (helper):** for sunflower (lb) net premium/unit is -42 c at standing 50 and
   -39 c at standing 100; for pumpkin (lb) -45 / -44. Corn and soybean (bu) are +6 / +56 and
   +82 / +208. The channel is profitable only on bushel grain.
2. **The cash gate is not a profitability gate.** `labourCents > cash` is checked, but a sale
   whose labour exceeds its premium (or its gross revenue) still settles as `OK` as long as the
   farm has cash. The ledger shows the loss, not a warning.
3. **Labour is a notional cash charge, not crew work.** No worker hours, work order, fatigue or
   owner time are recorded; `$18/h` is a provisional price. That is defensible for a sale desk,
   but it means "packing labour" cannot bind on crew availability, and the same 1.5 min/bu is
   charged whether or not any hand exists.

## How to fix

- Normalize the labour basis in `directLabourCostCents` (or at the call site) to a physical
  basis: charge minutes per bushel-equivalent (convert lb/cwt/bunch/kg through the catalog test
  weight), or give each channel a `labour_minutes_per_unit` tied to its own `capacity_unit` and
  refuse lots in another unit.
- Recalibrate `direct_csa.labour_minutes_per_unit` (1.5 is plausible per bushel, absurd per
  pound) and `oil_crush` (0.02/lb) against one published labour basis.
- Return a `labourExceedsPremium` (or `NEGATIVE_NET`) warning in the sale data when
  `labourCents >= revenueCents - lot book value`-style conditions hold, without refusing.
- If the intent is real packing work, book it through `recordOperatorHoursWorked` /
  a scheduler work order so crew availability binds; otherwise document the notional charge in
  the tool description.
