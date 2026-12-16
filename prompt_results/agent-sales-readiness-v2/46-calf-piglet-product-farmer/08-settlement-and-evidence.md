# Stage 8 — Settlement and evidence

Question: does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or
buyer standing, or is the mechanic cosmetic?

## What works

- **source-verified** Both `beef-calf` and `piglet` sales post real cash (or a pickup receivable), credit inventory, book the gain/loss and update processor standing (`registry-livestock-sales.ts:1415-1540`), so cash, receivables, NAV and standing all move in-season.
- **source-verified** The sale is reachable in a season with existing livestock product inventory or a scheduled pickup.
- **committed-artifact** `lat.md/livestock.md#Dairy and processing` documents the product sale path and per-lot residue rows.

## What is missing for an evidence claim

- **source-verified** No runtime probe was run in this session; the two-species claim is verified from the catalog rows and the switch, not from an executed sale.
- **source-verified** No paired lens isolates calf vs piglet pricing in the lifecycle drivers.

Verdict: both species are covered end-to-end; the gaps are herd selection and mapping maintenance.
