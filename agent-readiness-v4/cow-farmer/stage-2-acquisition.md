# Stage 2 — Acquisition (v4)

## Intended behavior

`prompts/02-cow-farmer.md` §3.2 and §4 require `buy_livestock` for dairy cows, beef cows and calves, `order_input` for feed/additives/bedding, `manage_forage`, `manage_pasture`, housing capacity, and invariant-safe purchase of mature stock.

## Current state

**Works.** `buy_livestock` accepts `ageDays`/`daysSinceBirth`, `adult`, `bred` and `daysBred` (`src/farmbench/tools/livestock/registry-livestock-sales.ts`), books ledger/ herd/ movement state, and resolves housing. Winter stored-forage quantities are integer-quantized in `src/farmbench/engine/livestock-nutrition.ts` so a fed 365-day season does not trip the fractional-lot invariant (F1 fixed). Post-v3 adult-purchase birth dates are now safe: `src/farmbench/engine/livestock-cohorts.ts#purchaseBirthDate:843` clamps to `bornYearIndex >= 0`, `bornDay ∈ [1,365]`, and `registry-livestock-sales.ts:1200` applies it to each purchased head — **N4 is FIXED**.

**Broken/missing.** F3 residual: the colostrum window is `COLOSTRUM_WINDOW_DAYS = 1` (`src/farmbench/engine/livestock-nutrition.ts`), easy to miss; a second in-year calving was never demonstrated. N5 is now FIXED with residual: `product`/`quantity` (`input-schema-fallbacks.ts:329,337`), `grainLotId`/`grainKg`/`proteinLotId` (`:190-192`) are exposed in the schema; `proteinKg` and the `TOOL_ARG_ALIASES` mapping `lot_id -> lotId` rather than `-> inventoryLotId` (`src/farmbench/tools/registry-types.ts:217`) remain.

## Fix

Widen the colostrum window to 2–3 days (or grace from last birth day), name `give_colostrum` in the calving alert's `requires`, and advertise/alias the real handler keys (`product`/`quantity`, `grainLotId`, `kind`, `species`).

## Verdict

Acquisition is functional and the critical mature-stock crash is fixed; argument vocabulary remains the main agent-facing friction.
