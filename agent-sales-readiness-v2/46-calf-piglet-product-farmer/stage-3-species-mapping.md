# Stage 3 — Species mapping

The mapping decides which herd a product sale debits and, now, whether a catalogued livestock product is saleable at all. Current source is safer than v1: unmapped products are rejected rather than settling cash with zero animal mutation. It is still hand-written and has no `piglet` case.

## What works

- `speciesForLivestockProduct` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:75-97`) is a nine-case switch mapping `eggs`/`spent-hens → layer`, `milk → dairy_cow`, `wool`/`lamb → sheep`, `pork → swine`, `beef-calf`/`cull-cow → beef_cow_calf`, `graded-carcass → feedlot`, `meat-chicken → broiler`.
- `speciesIdsForLivestockProduct` (`:99-112`) widens `cull-cow` and `graded-carcass` to two eligible species.
- **v1 silent-no-op fixed:** `isMappedLivestockProduct` (`:125-130`, with `NON_ANIMAL_LIVESTOCK_PRODUCTS` at `:120-122`) is called at `:222-229` and returns `INVALID_SALE` for any catalogued livestock product with neither a species nor an explicit non-animal exemption. `market-channels.ts:292` uses the same mapping to classify direct-channel products.

## What is broken or missing for an AI agent

- **No piglet case.** `default: null` at `:94-95` means a future `piglet` catalog row would be rejected as `INVALID_SALE` until a switch case is added — better than a silent no-op, but still blocks the persona until a code change lands.
- **Hand-maintained switch is a drift risk.** The switch must be edited in lockstep with `livestock.json`; there is no catalog-driven derivation from `animal.products`, so adding a product row without the case fails closed rather than working.
- Category classification elsewhere is coupled: `market-channels.ts:292` treats `speciesForLivestockProduct(crop) !== null` as the livestock test, so a new species needs the same edit for direct channels.

## How to fix

- Derive the mapping from `animals.json` `products` at catalog load (one source of truth) and keep the switch only as a validated override table; assert coverage over every saleable livestock product.
- Add `piglet → swine` and, if a per-head young-bovine product is introduced, `beef-calf → beef_cow_calf` remains unchanged.
- Keep the `INVALID_SALE` fail-closed behaviour and name the product id in the rejection data so the agent learns the missing mapping.

## Evidence

Source-verified: `registry-livestock-sales.ts:75-112,120-130,222-229`; `market-channels.ts:41,292`; re-export at `registry-livestock.ts:1587-1593`. Runtime probe unavailable (F-09).
