# Stage 5 — Sale call

`sell_machine` is exposed once, reachable through the dispatcher, engine-priced, and caller-price-safe. The previously dead `sellMachine` engine helper is now on the live path.

## What works

- Registered once at `src/farmbench/tools/registry/machinery.ts:511-514`, merged via `machineryToolEntries` (`:180,634`) into `TOOL_REGISTRY` (`registry.ts:166`); domain `machinery` is dry-run eligible (`registry.ts:370-376,396`).
- The tool takes only `machineId`; `input-schema-fallbacks.json#tools.sell_machine` exposes `machineId`/`machine_id` but **no price key**, so a caller-supplied price is not expressible. The handler itself never reads a price argument (`:517-551`).
- Quote chain: `machineSaleQuoteCents(machine)` → `auctionSettlement(grossCents)` → `proceeds = netCents` (`:548-552`). Every quote term is engine-derived.
- `sellMachine(posted, machineId, proceeds, {cashAlreadyPosted:true})` (`:608-610`) removes the asset without a second cash mutation; `buyMachine` is likewise live at `:481-483`. [[lat.md/machinery-labor#Machinery, labor, and stores#Acquisition and auctions]]

## What is broken or missing for an AI agent

- **The `@intentional-unwired` header on `equipment-acquisition.ts:1` is stale** — the helpers are now consumed by tools, so doc/reality drift remains (the helpers still accept a caller `proceedsCents` when `cashAlreadyPosted` is not set, a dangerous pattern if a future caller uses the bare helper).
- `leaseMachineCostCents` (`equipment-acquisition.ts:66-71`) and `contractorHireCents` (`:74-79`) still have no production caller; they are published helpers with only test callers.
- Result data omits `ignoredArgs`/`priceSource` because there is no price argument to ignore; an agent switching from `sell_product` (which hard-rejects prices) may expect the same feedback.

## How to fix

- Update `equipment-acquisition.ts:1` to state that the helpers are tool-consumed, and require `cashAlreadyPosted` or an engine-derived price in `sellMachine` so a bare call cannot mint cash.
- Wire or delete `leaseMachineCostCents`/`contractorHireCents` and update [[lat.md/machinery-labor#Machinery, labor, and stores#Acquisition and auctions]].

## Evidence

Source-verified: `tools/registry/machinery.ts:511-551,608-610,180,634`; `registry.ts:166,370-376,396`; `input-schema-fallbacks.json#tools.sell_machine`; `equipment-acquisition.ts:1,42-79`. Runtime probe unavailable (F-08).
