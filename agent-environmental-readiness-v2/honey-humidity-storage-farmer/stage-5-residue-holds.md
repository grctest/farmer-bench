# Stage 5 — Residue holds (honey-humidity-storage)

**Status: partially working.** Holds block sale, but do not force processing to pause.

## Design intent

Prompt §3.5 asks whether a residue hold actually forces processing to pause before a lot can be sold.

## What works

- `honeyLotHoldUntilTick` (`src/farmbench/engine/food-safety.ts:250-258`) derives a hold tick from the colony's apiary treatment withdrawal; `harvestApiaryHoney` stamps `lotHoldUntilTick` on the minted lot (`registry-apiary-harvest.ts:235-241, 326-328`).
- `apiarySaleBlocked` (`food-safety.ts:280-291`) checks both the apiary withdrawal and `lotHoldActive` (`:261-270`); the sale tool returns `HONEY_WITHDRAWAL_ACTIVE` with an enabling tool (`registry-livestock-sales.ts:573-585`).
- Observation and read tools surface `withdrawalActive`/`holdActive` (`observe-views.ts:1458-1461`; `w3-read-tools.ts:418-432`), so the agent can see the hold before attempting a sale.

## What is broken / missing

- The hold blocks **sale** only. `harvestApiaryHoney` still extracts, grades and mints the lot during a live withdrawal (`registry-apiary-harvest.ts:235-241`), so "force processing to pause" is not enforced. The CHANGELOG's "apiary withdrawal holds block honey sales" reflects exactly this narrower behavior.
- `manage_bees action=treat` sets the withdrawal window (`registry-livestock-bees-actions.ts:405+`), but there is no tool/flag that gates extraction on the same window.

## How to fix

Gate `harvestApiaryHoney` on `apiarySaleBlocked`/`honeyWithdrawalActive` (return `HONEY_WITHDRAWAL_ACTIVE` before minting), or split "extraction" from "processing" so held honey can be extracted but not graded/packed into a saleable lot.
