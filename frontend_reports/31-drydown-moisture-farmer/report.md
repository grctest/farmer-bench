# The grain dry-down and moisture farmer

## Verdict
Playable with manual fallback: every storage, drying, aeration and grain-sale tool exists in the registry and renders in Manual mode, but Guided Farm offers only harvest and inventory, so the moisture strategy must be run as an expert tool session.

## Player loop
1. Read crop maturity, predicted harvest moisture, humidity and work windows before cutting.
2. Harvest a mature, trafficable field; the lot arrives with moisture, test weight and damage.
3. Store the lot, dry batches to a target moisture inside dryer throughput and fuel budget, and aerate toward equilibrium.
4. Watch wet-holding, heating and mycotoxin risk clocks; avoid shatter and grade loss.
5. Sell before quality decays, comparing elevator drying/shrink dockage with spot outlets.
6. Repeat the cut/dry/sell cycle and keep ledger and NAV clean.

## Required actions
- Orientation: `get_field_status`, `get_storage_status`, `get_inventory`, `get_weather_forecast`.
- Cut: `harvest_field` (with the optional combine/moisture settings).
- Storage and conditioning: `store_grain`, `manage_storage action=estimate|dry|dry_batch|aerate`.
- Risk: wet-holding, mycotoxin and silo-heating alerts plus Night shrink.
- Sale: `settle_elevator`, `sell_spot` (specialty/direct outlets where applicable).
- Recovery: `ELEVATOR_REJECTED` → `manage_storage action=dry_batch`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| `get_field_status` | Covered ("Check a field") | Yes | Job only | No moisture/work-window emphasis in the result card |
| `get_storage_status` | Missing | Yes (schema form) | Job only | No bin/lot moisture, temperature or risk panel anywhere |
| `get_weather_forecast` | Missing (HUD shows today only) | Yes (Weather card, 7 days) | Job only | Guided cut timing is blind to the forecast |
| `get_inventory` | Covered | Yes | Job only | Inventory is aggregated by product, not lot/bin (`observation.ts:103-138`) |
| `harvest_field` | Covered | Yes | Job only | Optional moisture/settings fields are never rendered in Guided |
| `store_grain`, `manage_storage` | Missing | Yes | Job only | No drying/aeration chores; no bin or lot picker |
| `settle_elevator`, `sell_spot` | Missing | Yes | Job only | Guided's "Sell product" maps to `sell_product`, not a grain outlet |
| Wet-holding / mycotoxin alerts | Partial (journal text) | Yes (AlertList with tool chips) | Job only | Guided alerts cannot open the enabling tool |
| Rejection → `dry_batch` recovery | Missing | Yes, if the player knows the lot id | Job only | No guided recovery path |

## Critical gaps
1. **No storage or drying surface in Guided Farm.** The fixed action catalog (`src/_astro/src/game/action-catalog.ts:41`) contains no `manage_storage`, `store_grain`, `get_storage_status`, `get_weather_forecast`, `settle_elevator` or `sell_spot`. A Guided player can harvest and inspect inventory but cannot condition or sell grain.
2. **No lot/bin identity in the UI.** Turn context inventory is aggregated by product and unit (`src/_elysia/app/src/sessions/observation.ts:103-138`), and Manual's entity pickers only cover field, herd, work order, machine, worker, housing, crop and product ids (`src/_astro/src/islands/PlayScreen.tsx:239-274`). Every `manage_storage` lot or bin id must be copied out of inbox text.
3. **No grain sale outlet in Guided.** `sell_product` is the only Guided sale action; elevator and spot grain sale are separate tools, so the dry-and-sell loop cannot close.
4. **Risk clocks are invisible until they are text.** Wet-holding/mycotoxin/silo-heating notices surface only in the journal Alerts tab, which renders plain text with no enabling-tool button (`src/_astro/src/components/game/journal-panel.tsx:243-259`); alert-derived suggestions carry no `actionId` and cannot be opened (`src/_astro/src/game/suggestions.ts:71-83`).
5. **Guided weather is today-only.** The HUD reads just `context.weather.today` (`src/_astro/src/game/view-model.ts:125-152`), so the 7-day forecast that Manual already receives is not available for cut-timing decisions.
6. **The Shop dialog is unreachable.** `ShopDialog` is mounted but `setShopOpen(true)` is never called (`src/_astro/src/islands/GameScreen.tsx:112`, `:760-769`), so the seeds/inputs/animals/equipment/people tabs cannot be opened from Guided.
7. **The AI cockpit cannot run this persona.** It launches a generic run/season job with provider, model, seed and days (`src/_astro/src/islands/AIScreen.tsx`, `src/_elysia/app/src/jobs/kinds.ts`) but has no persona prompt, stance, live steering or takeover.

## Recommended UX
1. Add a **Grain & storage** card to Guided Farm: one row per lot/bin with moisture %, temperature, equilibrium target, days-to-risk, quantity and value, plus row actions Dry batch, Aerate, Estimate and Sell.
2. Expose storage lots/bins as first-class session entities so Manual forms and Guided dialogs get pickers instead of free-text ids.
3. Add drying and aeration chores to the Guided catalog with target moisture, batch size, fuel/cost preview and the same dry-run confirmation used by other chores.
4. Add an elevator/spot sale chore that lists outlets, shows gross vs paid bushels and dockage, and offers "Dry batch" directly when a lot is rejected.
5. Show the 7-day weather/humidity forecast and a cut-window badge on the field card and in the harvest dialog.
6. Turn wet-holding, heating and mycotoxin alerts into actionable cards that open the enabling tool.

## Priority
P1 - High. The persona's whole edge is moisture math, and it currently has zero Guided coverage while every underlying tool exists; this is a frontend surfacing problem, not a missing mechanic.

## Acceptance script
1. Start a farm with a fixed seed, 365-day horizon.
2. Plant and harvest a field in Guided Farm.
3. Open Grain & storage and verify the new lot appears with moisture, temperature and a risk countdown.
4. Dry a batch to the target; verify moisture drops and fuel/cost appears in the journal and ledger.
5. Aerate; verify the equilibrium estimate and fan cost are shown and persisted.
6. Sell via the elevator; verify a wet lot rejection offers a one-click Dry batch that resolves it.
7. In Manual, call `get_storage_status` and confirm the same lot data is returned; verify a lot picker, not a text id, is offered.
8. In the AI cockpit, launch a run and confirm the logs show drying decisions while no control lets the operator configure the persona or intervene mid-run.

## Core dependencies (out of scope)
- `src/farmbench/engine/drying.ts#resolveAerationHumidity` has no production caller (V31-01).
- Dryer target/hours are rejected by the schema (V31-04).
- All required tools exist in `TOOL_REGISTRY`; no core tool is missing.
- This report does not modify core: the UI can surface drying and lots, but aeration efficacy and dryer controls remain core work.
