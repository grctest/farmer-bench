# Stage 4 — Labour

**Works (source-verified).** `directLabourCostCents(labourMinutes, quantity)` (`src/farmbench/engine/direct-channels.ts:129`) converts packing/delivery minutes at `DIRECT_LABOUR_CENTS_PER_HOUR` (1,800c/h) into a cash charge. The sale tool:

- Checks affordability before posting (`market-channels.ts:948-956` for produce, `:747-755` for livestock products) returning `INSUFFICIENT_FUNDS` with `labourCents`.
- Posts a balanced entry `debit labor / credit cash` for the computed amount after the sale (`:972-998`), then refreshes `finance.cashCents` from the ledger (`:990-997`).

So gross cash from `sellSpotLot` is reduced by a real cost, not a display adjustment.

**Broken / missing.** No labour-stage defect. The helper has live callers and the ledger post is balanced. Note that `labour_minutes_per_unit` is catalog-supplied and every observed direct row is provisional estimate/low (F-03), so the *magnitude* is uncalibrated even though the posting is real.

**Fix.** Calibrate the labour-minute bands with the channel premium (F-03); no code change needed for the posting seam.

Grounding: `lat.md/marketing-channels.md#Direct channels` ($18/h packed labour), `lat.md/finance.md`.
