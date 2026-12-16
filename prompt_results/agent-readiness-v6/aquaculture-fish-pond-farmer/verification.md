# Verification - aquaculture fish-pond farmer

## Recorded inputs

Seed `14`, ruleset `realism_v1`, opening `standard`, horizon 365 days, individual livestock detail. No dispatcher run, provider, `bun test` or check chain: runtime is **not re-probed**.

## Symbols confirmed in current source

| Symbol | Location |
|---|---|
| Pond tool entries (`build_fish_pond`, `create_fish_harvest_work_order`, `stock_fish_pond`, `harvest_fish_pond`, `sell_fish`, `get_fish_pond_status`, `manage_fish_pond`) | `src/farmbench/tools/registry/crop-animal-expansion.ts:474,515,551,584,660,701,740` |
| `buildFishPond` | `src/farmbench/engine/animal-enterprises.ts:1095+` (owned-field gate `:1114`) |
| `createFishHarvestWorkOrder` / `harvestFishPond` | `src/farmbench/engine/animal-enterprises.ts:762,1282` |
| `advanceAquacultureNight` and its single caller | `src/farmbench/engine/animal-enterprises.ts:806`; `src/farmbench/engine/systems.ts:120` (system `aquaculture`, tick order `src/farmbench/engine/tick.ts:34`) |
| `sellFish` | `src/farmbench/engine/animal-enterprises.ts:1550`; public export `src/farmbench/public/engine.ts:961` |
| `fishLienSaleGuard` | `src/farmbench/engine/lender.ts:912` (defined), called at `src/farmbench/tools/registry/crop-animal-expansion.ts:672` |

## What the source establishes

- Seven pond tools are registered once; the pond cycle advances only through the canonical aquaculture tick system (no tool double-advances it).
- Harvest is a real `harvest` work order and `harvestFishPond` requires that persisted order.
- Sale is FIFO, lot-id-blind, blocks on any dead lot, and relies on the tool for the lien guard.

## What the source cannot establish

- Profitability of a pond cycle: the fish price is a provisional estimate (500c/lb) and no fixed-seed run was produced.
- Whether a dispatcher run reaches terminal state without harness faults.
