# The forage-and-hay enterprise farmer

## Verdict
**Playable with manual fallback.** Mowing, raking, baling, the head-day budget and a generic hay sale run from Manual, but lab testing and TMR mixing need a lot picker that does not exist, so the quality half of the enterprise cannot be executed.

## Player loop
- Read forage status, field state and the 7-day forecast; check eligible forage crops and storage capacity.
- Plant an eligible forage crop and schedule mow, rake and bale work orders around weather windows.
- Cure windrows over Night, watch moisture/quality/rain hits, bale into a provenance lot plus an ordinary hay lot, and pay storage.
- Set a head-day budget, send lots for delayed RFV tests, and feed hay/silage to the home herd or mix a TMR ration.
- Sell surplus lots at the tested price and reconcile seed, work, storage, spoilage, feed and sale.

## Required actions
- Orientation: `manage_forage` (`status`), `get_field_status`, `get_weather_forecast`, `get_profit_levers`, `get_storage_status`.
- Production: `order_input`, `plant_field`, `manage_forage` (`schedule operation=mow_forage|rake_forage|bale_forage`).
- Budget, labs and use: `manage_forage` (`budget`, `test`), `mix_tmr`, `manage_livestock` (`feed`).
- Sale: `sell_forage`, `get_inventory`.
- Clock: `end_phase`, `advance_one_day`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Forage status / cure advice | No | Yes - read tool, output in Inbox | Generic run only | No windrow or cure timeline |
| Plant forage crop | Yes | Yes | Generic run only | No forage eligibility filter |
| Schedule mow/rake/bale | No | Yes - field picker plus operation text | Generic run only | No cut-window or work-window guidance |
| Weather / drying window | Partial - today only | Yes - 7-day plus work windows | Generic run only | Guided lacks forecast for curing decisions |
| Test a baled lot | No | Blocked - `lotId` is hidden | Generic run only | No lot list or pending-test queue |
| Head-day budget | No | Yes - `targetHeadDays` numeric | Generic run only | No cover-days gauge |
| Feed / mix TMR | Partial - Feed a herd | Blocked - `hayLotId`/`silageLotId` hidden | Generic run only | No ration builder |
| Sell hay/silage | No | Partial - product picker and kg work, no lot choice | Generic run only | Sells the first matching lot, not the tested one |
| Storage / inventory | No | Yes - read tools; Holdings aggregates lots | Generic run only | Lot count only, no lot identity |
| Advance | Yes | Yes | Runs automatically | None |

## Critical gaps
- Guided Farm has no forage chore at all; `manage_forage` and `sell_forage` are absent from `src/_astro/src/game/action-catalog.ts:41-337`. The only related Guided actions are generic Plant, Harvest and Sell product.
- `manage_forage action=test` reads `lotId` (`src/farmbench/tools/registry-work-order-forage.ts:225-234`), but `lotId` is an entity key with no turn-context option and is hidden (`src/_astro/src/components/forms/schema-form.tsx:377-378`). A delayed RFV result cannot be requested.
- `mix_tmr` needs `hayLotId`/`silageLotId` and other lot ids (`src/farmbench/tools/input-schema-fallbacks.json`); none has a picker, so a ration cannot be built.
- `sell_forage` can omit `lotId` and then picks the first lot with that product (`src/farmbench/tools/registry/markets.ts:663-668`). With a provenance lot and an ordinary hay lot, the player cannot choose which one to sell.
- Holdings aggregates inventory by product and unit and shows only a lot count (`src/_astro/src/components/play/holdings-card.tsx:119-137`); there is no lot table with moisture, RFV, kg or value.
- No dashboard shows windrows, cure moisture, rain damage, storage capacity, spoilage or test status; `manage_forage status` is Inbox prose only.
- Session creation exposes no seed or opening scenario, so the weather-driven cutting cycle cannot be reproduced.

## Recommended UX
- Add a **Forage desk** to Guided: windrow cards (field, crop, acres, moisture, quality, rain hits, cure ETA) with Mow / Rake / Bale / Test buttons, plus a head-day budget gauge and cover-days readout.
- Add a lot table (provenance and ordinary) with id, product, kg, moisture, RFV, storage, value and actions Test / Sell / Mix; use it as the entity source for `lotId` and the TMR lot fields.
- Show the 7-day forecast and hay work windows beside the mow/bale actions, and explain blocked baling with the enabling action.
- Add a TMR ration builder with component pickers and a feed-share preview, and a sell dialog that shows lot, tested price and proceeds before posting.
- Render `manage_forage status`, `get_storage_status` and `get_inventory` as structured panels with raw output behind a disclosure.

## Priority
P1 - the harvest-and-sell loop is playable, but the enterprise's quality edge (labs, lot identity, ration) is not.

## Acceptance script
1. Start a Manual session; call `manage_forage action=status` and confirm windrows, storage bands and cover days appear in the Inbox.
2. Plant alfalfa, schedule mow then rake then bale on a field; advance phases and confirm the windrow moisture falls and a hay lot appears in Holdings.
3. Try `manage_forage action=test`; confirm no lot field is rendered and the call is rejected.
4. Set a head-day budget and confirm the cover-days readout.
5. Sell hay with `sell_forage product=hay quantityKg=...` and confirm cash posts once.
6. With two hay lots, confirm there is no way to choose the tested lot for sale (regression case).
7. Open Guided Farm and confirm no forage action exists.

## Core dependencies (out of scope)
- Every named tool is registered (`manage_forage`, `sell_forage`, `mix_tmr`, `manage_livestock`, `get_storage_status`, ...); no core tool is missing.
- Known core issue carried from the prompt, not re-audited here: F23-01 (High) - `sell_forage` takes `cropId` from caller input and ignores the lot's persisted `storageQuality.cropId` when checking certification coverage.
