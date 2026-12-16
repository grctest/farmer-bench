# Stage 8 — Settlement and evidence

Question: does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or
buyer standing, or is the mechanic cosmetic?

## What works

- **source-verified** A hauled elevator load posts cash through `sellSpotLot` plus dockage/queue entries, consumes the lot, and updates buyer standing via `recordBuyerSale` (`logistics.ts:1955`). The ticket is reconciled to that cash before the settled state is returned.
- **source-verified** Handling, freight, drying and queue costs are real deductions, not displays.
- **committed-artifact** `lat.md/marketing-channels.md#Elevator and freight` documents the settlement-receipt replay key and the live ticket path.

## What is missing for an evidence claim

- **source-verified** No runtime probe was run in this session; the "ticket = cash" claim rests on the reconciliation code, not an executed run.
- **source-verified** There is no paired counterexample lens for inspected vs clean lots in the lifecycle drivers.

Verdict: the live path is real and self-checking; only the published legacy calculator is inconsistent.
