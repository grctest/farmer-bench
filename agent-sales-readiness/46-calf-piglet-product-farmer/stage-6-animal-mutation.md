# Stage 6 — Animal mutation

The agent expects the sale to remove the correct animals from the correct species cohort. For young stock the mutation actually happens at `process_livestock`, not at `sell_product`; the sale handler's own head removal only fires for processor-pickup sales of a mapped species. A spot sale of a pre-minted calf lot is cash-and-inventory only, which is consistent (the head was already consumed) but non-obvious. For a piglet id, no species maps and no animal would be removed.

## What works

- `process_livestock` genuinely removes head from the herd: `removeHead(state, herdId, headCount)` (`src/farmbench/tools/registry/animal-care.ts:921`) and records a `transfer` herd movement (`:922-929`). Probe: buying 4 `beef_cow_calf` then processing 2 left `remainingHead:2`; the same held for `swine` (4 → 2).
- The minted lot is catalog-valued and carries the animal product id and grade: `PROC-<herd>-<year>-<day>-<n>` with `productId`, `quantity`, `unit`, `valueCents`, `grade:'A'` (`animal-care.ts:930-976`). Probe lot: `{qty:2, unit:'head', grade:'A', value:300000}` for beef-calf; `{qty:44, unit:'lb', grade:'A', value:3300}` for pork.
- `sellLivestockProduct` removes the sold quantity from inventory lots (`src/farmbench/tools/livestock/registry-livestock-sales.ts:644-673`), with a strict `remaining !== 0` guard that rejects a partial match. Probe: after selling 1 of the 2-head lot, `bookValueCents:150000` was removed from inventory and cash rose by the net revenue.
- Processor-pickup sales additionally decrement the correct species herd: `productSpecies = speciesForLivestockProduct(productId)` then `findIndex(herd.speciesId === productSpecies && herd.head >= headRemoved)` and a head write-back (`registry-livestock-sales.ts:675-723`). `beef-calf → beef_cow_calf` and `pork → swine` map correctly, so the right cohort is targeted.

## What is broken or missing for an AI agent

- **Mutation is split across two tools with no advertised contract.** `sell_product` on a spot lot removes inventory but no animal (`:710-723` only mutates `livestock` when `pickupItem !== null`, i.e. `schedulePickup` or `channel:'processor'` at `:178-180,697-708`). An agent that expects "sell my calf" to consume a calf will observe no herd change and cannot tell whether the sale was correct without reading the lot ledger.
- **F-03 — unmapped species remove no head.** If `productSpecies === null`, `herdIndex = -1` and `headRemoved = 0` (`registry-livestock-sales.ts:686-694`) even though cash can still post. A future `piglet` product with no switch case would settle cash with zero animal mutation; today the piglet id is rejected earlier at `:172-177` (probe: `UNKNOWN_ID`).
- **F-01 — no piglet cohort mutation path.** Piglets are young `swine` (`src/farmbench/engine/livestock-husbandry.ts:285-288`), and the only processable product is `pork` (`src/farmbench/catalog/data/animals/animals.json:95-101`). Selling a piglet cohort necessarily reduces a generic swine herd by a head count derived from a weight-based pork lot, not by a piglet id.
- `headRemoved` is capped by `min(requestedHead, quantity)` and, when no `head` argument is given, only defaults to `quantity` when `inventoryUnit === 'head'` (`registry-livestock-sales.ts:675-685`). For `pork` (lb) with no `head` argument, no animal is reduced even on a processor sale — an easy trap for an agent selling young pigs by weight.

## How to fix

- Return an explicit `animalsRemoved`, `herdId` and `mutationStage:'processing'|'pickup'` in both `process_livestock` and `sell_product` result data so the agent can reconcile the two-step mutation.
- Include `head` in the `sell_product` fallback schema for weight-based young-stock products (it is already a known key at `src/farmbench/tools/input-schema-fallbacks.json#tools.sell_product` and `headCount` in `TOOL_ARG_ALIASES` at `registry-types.ts:237`) and reject processor sales of a meat product when no positive head can be resolved.
- With the F-01 catalog/species fixes, map `piglet → swine` so a `piglet` lot removes head from the piglet/swine cohort explicitly ([[lat.md/livestock#Herds]]).

## Evidence

Source-verified: `animal-care.ts:921-929,930-976`; `registry-livestock-sales.ts:178-180,243-249,644-723`; `animals.json:95-101`; `livestock-husbandry.ts:285-288`; `input-schema-fallbacks.json#tools.sell_product`; `registry-types.ts:237`. Seed-1 probe: `buy_livestock beef_cow_calf head:4` → `process_livestock headCount:2` → `remainingHead:2`; `sell_product beef-calf qty:1` removed 1 head-unit of lot value and raised cash; `sell_product piglet` → `UNKNOWN_ID` (no mutation possible). See folder README.
