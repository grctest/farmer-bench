# Stage 2 — Structure sale

The defining action of this persona is realizing the NAV structures bucket. Unlike v1, a real `sell_structure` tool now exists: it derives an engine quote, rejects work-order/inventory-bound assets, ignores caller prices, removes the structure and posts a balanced ledger. What remains is discovery and runtime proof, not mechanics.

## What works

- `structuresToolEntries` registers `sell_structure` (`src/farmbench/tools/registry/structures.ts:59-68`) and is spread once into the canonical registry (`src/farmbench/tools/registry.ts:82,121`); it is phase `M/A/E` and domain `machinery`. [[lat.md/tool-catalog#Tool catalog#Machinery and labor]]
- The gross quote is engine-derived from `fullResaleValueCents ?? resaleValueCents` scaled linearly by condition (`structures.ts:44-56`) and settled through `auctionSettlement` with a 3% commission (`:105-110`).
- `structureInUse` refuses to sell a structure holding inventory or referenced by an active/reserved/paused work order, with `enablingTool: 'manage_storage'` (`structures.ts:21-42,90-101`).
- Price-like caller args (`priceCents`, `salePriceCents`, `marketValueCents`, …) are collected into `ignoredArgs` and never used (`structures.ts:9-19,102-104,189`). The handler removes the structure and posts cash/structures/gain-or-loss (`:117-176`). This is a genuine state mutation, not advisory.

## What is broken or missing for an AI agent

- **F-01:** no committed fixed-seed scenario calls `sell_structure`; `SALES_MECHANIC_SPECS.structure_land_sale` has a single `sell_land` step (`src/farmbench/runner/scripted.ts:1156-1176`). [[lat.md/validity-evidence#Baselines]]
- **F-02:** the `sell_structure` opportunity maps to `tool: 'sell_land'` (`src/farmbench/engine/profit-opportunities.ts:314-319`).
- **F-03:** `get_structure_status` still offers only `repair_structure` (`src/farmbench/tools/registry/infrastructure.ts:243`).
- Starting structures are carried at `resaleValueCents` with conditions 60–80 (`src/farmbench/engine/scenario.ts:59-108`); a sale books a `losses` debit for the condition gap, so the agent needs the quote preview to avoid surprise — but no `dry_run`/quote read tool exists for structures.

## How to fix

1. Add a `sell_structure` step to the `structure_land_sale` driver spec and publish proceeds/gain/NAV delta in the baseline.
2. Correct the opportunity's `tool` and the status tool's `enablingTool`.
3. Add a read-only `structureSaleQuoteCents` field to `get_structure_status` so the agent can preview gain/loss before the mutation.

## Evidence

`src/farmbench/tools/registry/structures.ts:9-19,21-56,59-195`; `src/farmbench/tools/registry.ts:82,121`; `src/farmbench/runner/scripted.ts:1156-1176,1230-1282`; `src/farmbench/engine/profit-opportunities.ts:314-319`; `src/farmbench/tools/registry/infrastructure.ts:222-245`; `src/farmbench/engine/scenario.ts:59-108`. Probe unavailable (EIO), see F-10.
