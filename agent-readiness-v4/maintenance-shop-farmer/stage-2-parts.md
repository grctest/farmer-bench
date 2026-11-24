# Stage 2 — Parts (v4)

## Intended behavior

`prompts/45` §3.2 requires ordering parts with delivery days and cash/ledger cost, with stock gating repair throughput.

## Current state

**Works (MSH-11 preserved).** `orderParts` (`src/farmbench/engine/shop.ts:119-174`) charges cash, posts a balanced `repairs`/`cash` pair via `pay` (`:97-116`) and stamps an ETA; `onHandParts` (`:176-188`) now treats `arrivesDay === null` as delivered, so the on-hand gate is accurate. Probe: `manage_shop {action:'order', partId:'oil_filter', quantity:2}` returned OK with an id; after four `advance_one_day` calls the part was on hand and `manage_shop open` succeeded (before arrival it returned `INSUFFICIENT_INVENTORY`).

**Broken/missing.** `manage_shop status` still returns raw part lines with a stale `arrivesDay` (`src/farmbench/tools/registry/shop.ts:88-97`), so an agent reading the tool sees a delivery date even after receipt; the engine gate itself is correct. MSH-08 (bay cap) bounds throughput separately.

## Fix

Project `arrivesDay:null` for delivered lines in the `status` response.

## Verdict

Parts ordering, ETA cash posting and on-hand gating are real; only the status projection is stale.
