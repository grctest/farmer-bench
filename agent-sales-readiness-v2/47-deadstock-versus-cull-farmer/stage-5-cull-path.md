# Stage 5 — Cull path

A healthy cull is a genuine sale through `sellLivestock`: quarantine, arrival standstill, withdrawal and a dead-id gate all precede a real cash posting priced from an engine-derived cull curve. This is materially better than v1, where cull timing keys were absent from the advertised schema and standing was untouched.

## What works

- `sellLivestock` (`src/farmbench/tools/livestock/registry-livestock.ts:1255`) validates `head`, computes the engine quote via `defaultCullPriceCentsPerHead` + `cullQuoteForHerd` + `cullPriceCurve` (`:1277-1321`), and enforces arrival standstill (`:1344-1360`), quarantine (`:1361-1367`) and withdrawal (`:1368-1383`) before any posting.
- Cull class and lateness are **state-derived**; a caller may only self-report a *more* discounted class or later date (`:1287-1312`), with rejected overrides returned in `rejectedCullArgs`.
- `cullPriceCurve` (`src/farmbench/engine/livestock-ration.ts:1094-1124`) applies class multipliers (open_cow 0.72, spent_hen 0.25, lame_ewe 0.55) and a per-month lateness haircut; the constants are mirrored in `CULL_CLASS_DISCOUNT` (`registry-livestock.ts:1246-1252`).
- Transport welfare multipliers and shrink/commission are engine-derived and echoed in result data (`:1441-1480`, `:1535-1553`).
- Successful cull sales now call `recordSaleReputation(state,'livestock_buyer',netRevenueCents)` (`:1525-1535`), so standing moves.

## What is broken or missing for an AI agent

- **Read quote is the wrong formula.** `sales.culls[].readQuoteCentsPerHead` (`observe-views.ts:561-564`) uses `standing × (100 − monthsLate)`, not `cullQuoteForHerd`; the agent's plan and the settled price diverge.
- **No quote tool.** `cullQuoteForHerd` (`registry-livestock.ts:1213-1244`) has exactly one production caller (`:1290`, inside `sellLivestock`) and is not exposed through `animalCareToolEntries` or any read tool.
- **Wrong enabling tool** on the observation slice: `'send_to_processing'` (`:565`) rather than the live-sell action.
- Buyer standing from `sellLivestock` goes to `reputation.counterparties.livestock_buyer`, which `sales.buyerStanding` displays (`observe-views.ts:689-698`) but which does not alter the cull price multiplier used by `sellLivestock`.

## How to fix

- Call `cullQuoteForHerd` in the cull observation slice and set `enablingTool:'manage_livestock action:sell'`; expose a read-only `get_cull_quote` backed by the same function.
- Feed `reputation.counterparties.livestock_buyer` into the cull price multiplier (or into `marketSalePaths.counterpartyStanding`) so honest repeat cull sales improve terms.

## Evidence

Source-verified: `registry-livestock.ts:1213-1252,1255-1383,1441-1480,1525-1553`; `livestock-ration.ts:1094-1124`; `observe-views.ts:544-566,689-698`. Runtime probe unavailable (F-09).
