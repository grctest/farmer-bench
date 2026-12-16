# Stage 4 — Labour

Question: is `directLabourCostCents` deducted as a real cost of packing and delivery?

## What works

- **source-verified** `directLabourCostCents(minutesPerUnit, quantity, hourly = 1,800)` = `round(minutes × quantity × hourly / 60)` (`direct-channels.ts:124-139`); the 1,800 c/h constant is `DIRECT_LABOUR_CENTS_PER_HOUR`.
- **source-verified** The sale path checks cash for the labour charge and refuses with `INSUFFICIENT_FUNDS` naming `borrow_operating_line` (`market-channels.ts:981-990`, `:1246-1255`).
- **source-verified** It posts the labour as a balanced ledger entry (cash credit) and reports `revenueCents: channelRevenue - labourCents` (`market-channels.ts:1065-1080`, `:1280-1295`, `:1136-1140`).

## What is broken

- **source-verified** Labour is charged as a cash expense but is not tied to actual crew hours or availability; a farm with no workers still pays the notional labour and no work-order/labour record is created. It is a cash sink, not a labour market interaction.
- **source-verified** The labour minutes come from the channel catalog, so a channel with `labour_minutes_per_unit` absent charges zero labour.

Fix: book the hours to the labour system (or require available crew) instead of a pure cash charge.
