# Stage 6 — Sale tool

**Stage verdict: works through a private helper; named tool missing.** **Evidence: source-verified.**

Intent: `lat.md/marketing-channels.md#Marketing channels`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1`; fixed seed 1.
- Observed ledger delta: none obtained (Bun absent). Committed proxy cash delta 5,946c seed 3 (**committed-artifact**) does not exercise this tool.
- Source symbols inspected: `tools/registry/markets.ts#sellFinishedGoodLot` (`:111-211`, private) with sole caller `:675` inside the registered `sell_product` tool (`:654`); `tools/registry.ts:161` registers `marketsToolEntries`; `tools/registry/market-channels.ts#sell_direct` (`:335`); `engine/market-system.ts:1180` calls `finishedGoodSaleGate`.

Inventory is debited and cash credited at `markets.ts:181-206`, but the prompt-named tool has no dispatcher route (F-01).
