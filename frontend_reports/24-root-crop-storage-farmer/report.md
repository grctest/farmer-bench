# The root-crop storage specialist (potatoes and sugar beets)

## Verdict
**Playable with manual fallback.** Root-crop production runs through the Guided crop chores, and curing/storing is now addressable: inventory lots, storage structures and infrastructure assets appear in the universal Records directory and become pickers in Manual forms. Guided still has no storage desk, and the More Tools dialogs for `store_root_crop`/`manage_storage` expose no optional lot or structure fields, so the storage half of the persona has to be driven from Manual. No runtime behavior was re-probed; this pass is a frontend source review.

## Player loop
- Read field, soil, crop guide and weather; check planting/harvest windows, root price units and storage prerequisites.
- Order seed, plant potatoes or sugar beets, scout/spray/fertilise/irrigate through blight pressure, and harvest into graded lots.
- Build or book root storage, cure the lots, store them with catalog storability, and watch quality/quantity decay over Night.
- Sell through the supported spot/direct outlet before grade loss eats the margin.
- Reconcile seed, spray, storage capital, shrink, freight and sale, and repeat a second lot/cycle.

## Required actions
- Orientation: `get_field_status`, `get_soil_status`, `get_crop_guide`, `get_weather_forecast`, `get_profit_levers`.
- Production: `order_input`, `plant_field`, `scout_field`, `spray_field`, `fertilise_field`, `irrigate_field`, `harvest_field`.
- Storage: `build_root_storage`, `store_root_crop`, `manage_storage`, `get_storage_status`.
- Sale: `sell_spot`.
- Clock: `end_phase`, `advance_one_day`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Plant / tend / harvest | Yes - crop chores incl. tillage | Yes | Generic run only | No root-crop variety or blight guidance |
| Weather / blight context | Partial - today only | Yes - 7-day plus work windows | Generic run only | No blight pressure panel |
| Build root storage | No chore; More tools specialist | Yes - name/capacity/unit fields; new structure appears in Records | Generic run only | No cost or capacity preview, no storage planner |
| Store root crop | More tools specialist; dialog has no lot/structure fields | Yes - lot and structure pickers | Generic run only | Parameterized storage requires Manual |
| Manage storage | More tools specialist; dialog has no action/lot fields | Yes - lot/structure pickers; grain and root controls mixed | Generic run only | No action-scoped form |
| Storage status / decay | More tools read | Yes - optional lot picker, output in Inbox | Generic run only | No cure countdown, shrink chart or grade table |
| Sell roots | Partial - Sell product; `sell_spot` via More tools/Manual | Partial - `sell_spot` with lot picker | Generic run only | Wrong outlet risk; no price/grade preview |
| Inventory / NAV | Yes - Check inventory | Holdings aggregates lots | Generic run only | No lot grade, moisture or value table |
| Advance | Yes | Yes | Runs automatically | None |

## Critical gaps
- **No storage, curing or root-sale chore in Guided.** The storage tools are reachable only through the specialist fallback in More Tools (`src/_astro/src/game/action-catalog.ts:624-640`), and because `store_root_crop`/`manage_storage` declare no required argument group, their Guided dialogs render no lot, structure, action or cellar fields (`action-catalog.ts:544-561`; `src/_astro/src/components/game/action-dialog.tsx:104-117`).
- **Manual can address the entities but has no storage-specific picker.** Lots and structures are in the Records directory (`src/_elysia/app/src/sessions/records.ts:135-184`) and are mapped to `lotId`/`structureId` options (`src/_astro/src/game/entity-options.ts:69-94`), so the old hidden-field block is gone; entity keys with no records render as hinted text (`src/_astro/src/components/forms/schema-form.tsx:732-754`). But `destinationStructureId`/`toStructureId` do not match the `structureId` option family, and `get_storage_status` has no structured readout.
- **No storage view.** Curing progress, temperature/humidity, storability class, grade, tare/shrink and decay are not shown anywhere; `get_storage_status` is Inbox prose (`src/farmbench/tools/registry/observability.ts:229-245`), and Holdings still aggregates inventory by product/unit with a lot count (`src/_astro/src/components/play/holdings-card.tsx:125-132`).
- **One form for grain and root actions.** `manage_storage` mixes drying/bin-prep controls with root curing, and fields are not filtered by the selected action.
- **Shop does not sell storage.** The Shop is now reachable (`src/_astro/src/islands/GameScreen.tsx:607-613`), but its tabs are seeds/inputs/animals/equipment/people (`src/_astro/src/components/game/shop-dialog.tsx:8-16, 114-148`), so `build_root_storage` must still be found in More Tools/Manual.
- **No ruleset or opening scenario.** New Farm now exposes seed, blind seed and horizon (`GameScreen.tsx:542-569`), but the request carries no ruleset or scenario selection (`src/_elysia/app/src/protocol.ts:516-533`).

## Recommended UX
- Add a **Root storage** desk: lot table (crop, cwt/t, grade, moisture, storage quality, value, days in storage) and bin cards (capacity, temperature, humidity, condition) with Cure / Store / Move / Sell.
- Extend entity mapping so `structureId`, `destinationStructureId`, `toStructureId` and `fromStructureId` all use the structure picker, and give `get_storage_status` a lot picker.
- Render optional schema fields in Guided (or add curated `extraInputs`) for storage, shop and finance tools so More Tools dialogs are not empty.
- Show a cure countdown and a decay/shrink projection before and after storing, plus the catalog storability band for the chosen crop.
- Separate root actions from grain drying/bin-prep in the `manage_storage` form (hide `prep_bin`/drying controls unless a grain lot is selected).
- Give `sell_spot` a grade-adjusted price and freight preview, and mark root lots in Holdings as sellable or storage-only.
- Add blight pressure and harvest-window context to the field card.

## Priority
P1 - production is fine, but storage is the persona; the loop is now drivable only by falling back to Manual for every storage call.

## Acceptance script
1. Start a Manual session; plant potatoes, scout/spray, harvest, and confirm a root lot appears in Holdings with a lot count.
2. Build a root storage structure and confirm its cost and capacity.
3. Open `store_root_crop`: confirm `lotId` and `structureId` render as pickers (or hinted text when no records exist) and the call can be staged.
4. Run `manage_storage action=prep_bin` on a root lot and confirm the grain-only controls are still mixed into the same form.
5. Sell a root lot with `sell_spot` and confirm the lot picker works but there is no grade or freight preview.
6. Open More Tools, search `manage_storage`, and confirm the storage tools are listed as generic specialist actions whose dialogs have no lot/structure controls.
7. Repeat at the year boundary and confirm stored lots persist in the readout.

## Core dependencies (out of scope)
- Every named tool is registered (`build_root_storage`, `store_root_crop`, `manage_storage`, `get_storage_status`, `sell_spot`, `harvest_field`, ...); no core tool is missing.
- Known core issue carried from the prompt, not re-audited here: F24-01 (High) - `store_root_crop` accepts caller `clampCondition`/`frostProtection` and persists it without requiring a real structure or posted protection cost.

## Post-pass update
- **What changed since the first pass:** A universal Records directory now walks farm state and publishes entity ids (`src/_elysia/app/src/sessions/records.ts:135-184`), and both Manual and Guided forms map those records to entity pickers (`src/_astro/src/game/entity-options.ts:69-94`; `src/_astro/src/components/forms/schema-form.tsx:676-754`). Shop, Records and the More Tools index are reachable in Guided (`src/_astro/src/islands/GameScreen.tsx:606-629, 810-835`), a crew panel and tillage chores exist (`action-catalog.ts:53-62, 156-164, 289-309`), and New Farm accepts seed, blind seed and horizon (`GameScreen.tsx:542-569`). The verdict moved from **Not playable** to **Playable with manual fallback**.
- **What still blocks it:**
  - Frontend-fixable: no storage/cure dashboard or lot-grade table; Guided specialist dialogs collect no optional arguments; `toStructureId`/`fromStructureId` lack pickers; grain and root controls share one form; Shop has no storage tab; storage status is Inbox prose.
  - Core dependencies: F24-01 (caller-supplied clamp/frost protection can be persisted without a real structure or posted cost). No core tool is missing.
