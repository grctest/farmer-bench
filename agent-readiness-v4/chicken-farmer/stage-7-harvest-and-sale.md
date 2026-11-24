# Stage 7 — Harvest and sale (v4)

## Intended behavior

`prompts/01-chicken-farmer.md` §3 asks for `sell_product` aliases `eggs`, `spent-hens`, `meat-chicken`, processor delivery slots and auction paths, with real grade/settlement rather than notice-only results.

## Current state

**Works (source-verified, runtime not re-probed).** `sell_product` aliases settle through `src/farmbench/tools/livestock/registry-livestock-sales.ts`, including `eggShellQualityMultiplier` (`:124-142`, `:226-251`) and grade/`honeyQualityMultiplier`-style settlement logic (CF-17). `process_livestock` (`src/farmbench/tools/registry/animal-care.ts`) mints saleable, catalog-priced lots for spent hens and meat chickens (CF-6). `send_to_processing` computes `payoutPerHead × headCount`, enforces withdrawal and per-head sale gates, and honours `processorDeliverySlots` (`src/farmbench/tools/registry/markets.ts`, `src/farmbench/engine/livestock-processing.ts`; CF-3, CF-4, CF-16). The genetics ledger cap matches the invariant (`src/farmbench/engine/livestock-cohorts.ts`, CF-7).

**Broken/missing.** No money defect remains for poultry sale. The only residual touching this stage is CF-20: `CORE_TOOL_ARGUMENTS` (`src/farmbench/providers/prompt.ts:117`) omits `sell_product`/`send_to_processing` keys for text-only providers. `src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS` covers tool-native callers.

## Fix

Advertise the sale keys in the text cheat-sheet; no settlement code change required.

## Verdict

Sale paths are exposed, reachable and correctly settled.
