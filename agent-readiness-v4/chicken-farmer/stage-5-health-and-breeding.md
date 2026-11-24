# Stage 5 — Health and breeding (v4)

## Intended behavior

`lat.md/livestock-systems.md#Disease and health` and `prompts/01-chicken-farmer.md` §3 require vaccination/treatment with withdrawal periods, parasite handling, `manage_herd_work`, shop/repair, and a guarantee that a treated bird cannot be sold early.

## Current state

**Works (source-verified, runtime not re-probed).** Sale gates are enforced on both primary paths: `checkLivestockSaleAllowed`/`saleGateForHerd` in `src/farmbench/tools/registry/markets.ts` and `process_livestock` in `src/farmbench/tools/registry/animal-care.ts` return `WITHDRAWAL_BLOCKED` with remaining ticks (CF-4). `process_livestock` mints catalog-priced `spent-hens`/`meat-chicken` lots that `sell_product` settles (CF-6). `manage_herd_work` and `manage_shop` actions are registered with real ledger/mutation effects; work-order recovery alerts name `repair_machine` then `activate_work_order` (cross-cutting fix).

**Broken/missing.** No poultry-specific health defect remains from v3. The general advisory residuals CF-19 (mortality stubs) and CF-20 (text cheat-sheet omits `process_livestock`/`send_to_processing` keys) still apply to a text-only caller here: `src/farmbench/providers/prompt.ts#CORE_TOOL_ARGUMENTS:117` lists `manage_livestock: ['action','herd_id']` and `order_input: ['product','qty']` but not the processing/sale keys. Native fallback schemas cover them, so this is a convenience gap only.

## Fix

Add `process_livestock: ['herdId','headCount','product']` and `send_to_processing: ['species','headCount']` to `CORE_TOOL_ARGUMENTS` at `src/farmbench/providers/prompt.ts:117`.

## Verdict

Withdrawal and treatment settlement are correct; only text-caller ergonomics drift.
