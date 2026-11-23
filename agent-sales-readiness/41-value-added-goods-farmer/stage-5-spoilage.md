# Stage 5 — Spoilage

The agent must be able to hold a finished lot past its shelf life and see the sale refused without cash being minted. That is exactly what happens: the nightly domain pass marks expired batches and haircuts their book value, and both finished-good sale tools reject a spoiled batch with `EXPIRED_PRODUCT` before `sellSpotLot` runs. The gap is at the edges — the haircut is a NAV write-down with no salvage sale, the observation alert does not name an enabling tool, and the documented processed-good food-safety gate is not called on the sale path.

## What works

- `advanceProcessingNight` (`src/farmbench/engine/value-added-processing.ts:502-542`) computes `now = yearIndex*365 + day`, finds unspoiled batches past `producedYearIndex*365 + producedDay + shelfLifeDays` (`:508-515`), applies one `SHELF_LIFE_SPOILAGE_SHARE = 0.6` haircut to matching lots' `valueCents` (`:519-527`, constant at `:196`), and sets each batch `spoiled:true` (`:534-538`). The guard `batches === undefined → state` keeps unowned farms byte-identical (`:506-507`). [[lat.md/crop-operations#Value-added processing]]
- Live caller: `src/farmbench/engine/labor-system.ts:548` inside `runNightDomainPasses` (`:537-559`), invoked on owner-only farms at `:598` and on the hired-labour path at `:943`. This is a real production caller, not a test-only reference.
- Sale-side gate: `sellFinishedGoodLot` returns `{ok:false, code:'EXPIRED_PRODUCT'}` at `markets.ts:122-125` before `sellSpotLot` at `:126`, and `sell_direct` returns the same code at `market-channels.ts:323-338` before settlement at `:549`. `EXPIRED_PRODUCT` is a canonical tool code (`src/farmbench/tools/tool-codes.ts:147`) and `toolStatusForCode` maps it to agent-visible `rejected` (`src/farmbench/tools/registry-types.ts:305-323`).
- `assertValueAddedState` (`src/farmbench/engine/state/invariants-extra.ts:707`) validates line/batch caps and ids on every tick via `src/farmbench/engine/state/invariants.ts:113`.
- Seed-1 probe: after staging `batch.spoiled = true`, `sell_product {product:'processed_cheese', quantity:5}` returned `EXPIRED_PRODUCT` and `finance.cashCents` was unchanged at 999,750c. The regression suite also covers the haircut and gate (`tests/unit/engine/nutrient-split-timing.test.ts:208`, `tests/unit/engine/value-added-processing.test.ts` — source-level confirmation only).

## What is broken or missing for an AI agent

- **F-06 — the documented food-safety gate is dead on this path.** `finishedGoodSaleBlock` (`src/farmbench/engine/food-safety.ts:208-216`) has no production caller; `residueTestRequired` explicitly returns true for `processed_*` products (`:42-43`), but `residueTestOutcome` (`food-safety.ts:99`) is only called by `src/farmbench/tools/livestock/registry-livestock-sales.ts:292`. `sell_product` → `sellFinishedGoodLot` → `sellSpotLot` bypasses both. This is in scope because the finished-good sale directly determines whether the documented gate applies. [[lat.md/compliance-trade#Food safety]]
- **F-11 — spoilage has no salvage path and only writes down value.** `advanceProcessingNight` reduces `valueCents` by 60% but never reduces `quantity` (`value-added-processing.ts:519-527`), and the sale gate then makes the whole lot unsellable. The agent cannot liquidate a spoiled lot at a discount; the only trace is a NAV write-down. The "spoiled but full quantity" shape is also easy for a future caller to misuse (the current gate does match by `outputLotId`, so today it is safe).
- `valueAddedAlerts` (`observe.ts:3083-3096`) reports spoilage only as free text with no `requires` field, so the agent sees a medium-severity finance alert but no structured next action (F-03).
- The spoilage trigger is a date comparison inside the engine, not a queryable "days remaining" field; the agent must derive expiry from `producedDay + shelfLifeDays` in `get_value_added_status` (`registry/value-added-processing.ts:78-92`).

## How to fix

1. Route the finished-good sale through `finishedGoodSaleBlock` and `residueTestOutcome` using `processedFromLotId` as the origin lot; either wire the existing helper or delete it so there is one live gate (F-06).
2. Add a bounded `expiresOnAbsoluteDay`/`daysRemaining` field to batches and to `get_value_added_status`/`Observation.valueAdded`, and give the spoilage alert `requires:'get_value_added_status'` (F-03).
3. Decide and document whether a spoiled lot may be sold into a salvage channel with the haircut applied; if so, gate on `spoiled && !allowSalvage` rather than `spoiled` alone, and keep `EXPIRED_PRODUCT` for the regular path (F-11).

## Evidence

Source-verified: `src/farmbench/engine/value-added-processing.ts:196,502-542`; `src/farmbench/engine/labor-system.ts:537-559,588-598,943`; `src/farmbench/tools/registry/markets.ts:122-136`; `src/farmbench/tools/registry/market-channels.ts:323-338,549`; `src/farmbench/tools/tool-codes.ts:147`; `src/farmbench/tools/registry-types.ts:305-323`; `src/farmbench/engine/food-safety.ts:42-43,99,208-216`; `src/farmbench/tools/livestock/registry-livestock-sales.ts:292`; `src/farmbench/engine/state/invariants-extra.ts:707`; `src/farmbench/engine/state/invariants.ts:113`; `tests/unit/engine/nutrient-split-timing.test.ts:208`. `--seed 1` probe: staged spoilage → `EXPIRED_PRODUCT`, cash unchanged. The spoilage flag was staged directly, not produced by 60 night ticks; the night-caller chain is source-verified. Probe availability caveat: see F-10.
