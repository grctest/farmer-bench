# Stage 5 — Relist cost

The relist tool is reachable and charges the published 7,500¢ fee through the ledger. This closes v1's "fee never charged" concern, but failed listings are not surfaced in observation so the agent may not know to relist.

## What works

- `relist_machine_auction` (`src/farmbench/tools/registry/machinery-auction.ts:321-427`) accepts only `not_sold` listings (`:337-347`), validates an optional new reserve (`:364-380`) and checks cash (`:381-387`).
- The fee is charged with a balanced `contractor_expense` debit / `cash` credit via `applyEffects` (`:388-405`) and accumulated in `listing.relistCostCents` (`:411-413`); the result echoes `status:'relisted'`, `relistCostCents` and the new reserve (`:414-424`).
- `AUCTION_RELIST_COST_CENTS` (`machinery.ts:1096`) is engine-derived; no caller-supplied fee is accepted, closing the v3 caller-controlled-fee defect. [[lat.md/tool-domains#Schema fallbacks]]
- `lienSaleGuard` is re-checked on relist (`:348-362`).

## What is broken or missing for an AI agent

- **No observation of `not_sold`.** `observe-views.ts:483` filters only `open` listings, so the enabling tool `relist_machine_auction` is never advertised after a reserve failure.
- **No listing expiry.** A `relisted` or `open` listing persists until an explicit settle/relist; there is no night pass that withdraws stale listings, so inattentive agents accumulate dead state. [[lat.md/events-markets#Events]]
- The relist fee is charged against the *current* cash balance; if cash is tight the agent gets `INSUFFICIENT_CASH` with no option to abandon the listing (there is no `withdraw_machine_auction` tool).

## How to fix

- Add failed/relisted listings to `sales.auctions` with `enablingTool:'relist_machine_auction'` and a `NEEDS_RELIST` alert.
- Add a bounded listing lifetime and a night pass that withdraws stale `open`/`relisted` listings, plus a `withdraw_machine_auction` tool.

## Evidence

Source-verified: `machinery-auction.ts:321-427`; `machinery.ts:1096`; `observe-views.ts:483`; `dispatcher/registry` route at `registry.ts:166`. Runtime probe unavailable (F-07).
