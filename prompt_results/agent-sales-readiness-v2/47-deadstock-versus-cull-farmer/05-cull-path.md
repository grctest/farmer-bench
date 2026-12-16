# Stage 5 — Cull path

Question: does `sellLivestock` expose a real sale for a live cull, with `saleGateForHerd` enforcing
eligibility?

## What works

- **source-verified** `sellLivestock` prices from the engine cull curve (`defaultCullPriceCentsPerHead` × `cullPriceCurve` × procedure × welfare) and posts cash, herd head/book value and buyer standing (`registry-livestock.ts:2741-3000`).
- **source-verified** `saleGateForHerd` (through `liveHeadSaleGateBlock`) blocks withdrawal, quarantine, standstill and deadstock before any cash (`livestock-cohorts.ts:1706-1800`; `registry-livestock.ts:1649-1670`).
- **source-verified** Dead animals named in a sale are rejected with `DEADSTOCK_NOT_SALEABLE` and `domainCode` (`registry-livestock.ts:2850-2885`).
- **source-verified** Caller price arguments are ignored and echoed (`:2727-2750`).

## What is broken

- **source-verified** The gate blocks the whole herd when a herd-level withdrawal is active, even if only some animals are treated; the agent must pass `animalIds` to sell clean animals.
- **source-verified** There is no separate "cull candidate" list or cull-class filter on the sale; the agent must know which animals are culls.

Fix: expose a filtered cull selection with per-animal quotes and default to clean animals when a partial withdrawal exists.
