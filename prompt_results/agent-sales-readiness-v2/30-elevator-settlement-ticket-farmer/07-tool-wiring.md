# Stage 7 — Tool wiring

Question: is `settle_elevator` exposed and settled through the dispatcher rather than returning a
notice?

## What works

- **source-verified** `settle_elevator` is a registered logistics tool (`src/farmbench/tools/registry/logistics.ts`, elevator settlement handler at `:1690-2120`) included in the tool grid.
- **source-verified** It mutates state and cash: it calls `sellSpotLot` (`logistics.ts:1915-1935`), then posts extra dockage and queue cost as balanced entries, updates receipts/scheduled state, and returns the settled state with the ticket.
- **source-verified** It refuses (with the unchanged state) when the ticket does not reconcile to the cash delta (`logistics.ts:2015-2030`).
- **source-verified** `haul_load` uses the same `buildSettlementTicket` for its settlement (`logistics.ts:874`), so the tool family is wired.

## What is missing

- **source-verified** The tool result is large and mixes engine-level lines with derived ones; there is no short `receiptId`/`netCents` summary field the agent can quote in a follow-up.
- **source-verified** The `inspect` argument is echoed in `ignoredArgs` (`logistics.ts:2100`), which can surprise an agent that expected to force an inspection.

No notice-only defect found.
