# The bin-and-silo steward farmer

## Verdict
**Playable with manual fallback.** The storage-conditioning loop is now addressable: bins, lots and infrastructure assets appear in the Records directory and become pickers in Manual forms, and every storage tool is listed in More Tools. But Guided has no storage chore, the specialist dialogs expose no fields, and there is still no bin card or storage dashboard. No runtime behavior was re-probed; this pass is a frontend source review.

## Player loop
- Prep and bait bins before fill; confirm the prep stamp and empty-bin threshold.
- Store grain into a bushel-capacity structure (or move lots between structures).
- Watch lot moisture, grain temperature, wet-holding clocks and heating/mycotoxin risk each day.
- Aerate toward equilibrium, inspect and repair failed bins, and keep the silo sound.
- Sell before quality decays (spot, delivery, haul, elevator settlement) and reconcile cash and NAV.

## Required actions
- Read: `get_storage_status`, `get_infrastructure_status`, `get_bin_safety_status`, `get_inventory`.
- Condition: `manage_storage action=prep_bin|bait|bin_prep_status|aerate|move|enter_bin`, `store_grain`.
- Repair: `inspect_infrastructure_asset`, `repair_infrastructure_asset`.
- Sell and settle: `sell_spot`, `schedule_delivery`, `haul_load`, `settle_elevator`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Read storage, infrastructure, bin-safety status | More tools reads | Yes - read tools, output in Inbox; lot picker on storage status | Generic run only | No storage dashboard |
| Prep or bait a bin | More tools specialist; no fields | Yes - structure picker | Generic run only | No prep-stamp or empty-bin readout |
| Store or move grain | More tools specialist; no fields | Yes - lot and structure pickers; move destination free text | Generic run only | No capacity or moisture-spread preview |
| Aerate a lot | More tools specialist; no fields | Yes - lot picker plus airflow fields | Generic run only | No aeration control card |
| Inspect or repair a failed bin | More tools specialist; no fields | Yes - asset picker | Generic run only | No failed-asset view or repair shortcut |
| Sell and settle grain | Sell product chore only; logistics in More tools | Partial - lot picker for spot, delivery, haul, settle | Generic run only | No grain-sale workflow in Guided |
| Inventory | Yes - inventory action | Yes | Generic run only | Aggregated only; no per-bin lots |
| Advance the clock | Yes | Yes | Yes - the runner advances automatically | None |

## Critical gaps
- **No storage chore in Guided.** Every storage and infrastructure action is reachable only through the specialist fallback in More Tools (`src/_astro/src/game/action-catalog.ts:624-640`), and because these tools declare no required argument group, their dialogs render no action, lot, structure or safety fields (`action-catalog.ts:544-561`; `src/_astro/src/components/game/action-dialog.tsx:104-117`).
- **Entity addressing is fixed, but not complete.** Structures (`state.structures`), inventory lots and infrastructure assets are all walked into Records (`src/_elysia/app/src/sessions/records.ts:135-184`) and mapped to `structureId`, `lotId` and `assetId` options (`src/_astro/src/game/entity-options.ts:69-94`), so `store_grain`, `prep_bin`, `aerate`, `enter_bin`, `inspect_infrastructure_asset` and `repair_infrastructure_asset` can be addressed. `toStructureId`/`destinationStructureId` do not match the structure option family and remain text (`src/_astro/src/components/forms/schema-form.tsx:732-754`).
- **No bin card.** Capacity, moisture, temperature, wet-holding clock, prep stamp, heating risk and failed flags have no structured display; `get_storage_status` output is Inbox prose (`src/farmbench/tools/registry/observability.ts:229-245`).
- **Grain and root controls share one form.** `manage_storage` exposes drying/bin-prep, aeration and root-curing keys together with no action-scoped filtering.
- **Shop does not sell storage equipment.** The Shop is now reachable (`src/_astro/src/islands/GameScreen.tsx:607-613`) but has no storage tab (`src/_astro/src/components/game/shop-dialog.tsx:8-16, 114-148`).
- **No ruleset or opening scenario.** New Farm accepts seed, blind seed and horizon (`GameScreen.tsx:542-569`) but the request has no ruleset/scenario selection (`src/_elysia/app/src/protocol.ts:516-533`).

## Recommended UX
- Add a **Storage** card (Guided and Play): one row per bin with capacity/used, moisture, grain temperature, wet-holding clock, heating risk, prep stamp, failed badge, and Prep / Aerate / Move / Inspect / Repair / Sell buttons.
- Extend entity mapping so `structureId`, `toStructureId`, `destinationStructureId` and `fromStructureId` all share the structure picker, and `settle_elevator` gets a ticket picker from settlement records.
- Add Guided chores for Prep bin, Aerate lot, Store grain and Move grain, and a grain-sale flow covering `sell_spot`, `schedule_delivery`, `haul_load` and `settle_elevator`.
- Show bin-safety status as a checklist (oxygen, crust, harness, observer) before `enter_bin`.
- Render storage/infrastructure/bin-safety reads as structured panels with raw output behind a disclosure.
- Add a storage/equipment tab to the Shop.

## Priority
P1 - storage work is a repeatable daily loop and the UI still surfaces it only as unparameterized generic tools, so the persona runs entirely from Manual.

## Acceptance script
1. Start a Manual session; call `get_storage_status` and confirm bins and lots appear in the Inbox.
2. Run `manage_storage action=prep_bin` with a structure picker; confirm the prep result posts.
3. Run `store_grain` with lot and structure pickers; confirm the lot moves into the bin.
4. Call `get_inventory` and confirm grain lots also appear in Records with copyable ids.
5. Sell a lot through `sell_spot` with the lot picker; confirm cash posts once.
6. Open More Tools and confirm the storage actions are generic specialist entries with no guided chore or bin card.
7. Confirm the Shop has no storage/equipment tab and that Records lists structures, lots and infrastructure assets.

## Core dependencies (out of scope)
- All required tools exist in the registry (`manage_storage`, `store_grain`, `get_storage_status`, `inspect_infrastructure_asset`, `repair_infrastructure_asset`, `sell_spot`, `settle_elevator`); no core tool is missing.
- Known core issue carried from the prompt, not re-audited here: M-42-3 (Medium) - `binPrepSpoilageMultiplier` keys only on last-prep year/day and `binBaited`, and the empty-bin fraction is enforced on one tool path only.

## Post-pass update
- **What changed since the first pass:** A universal Records directory publishes structures, lots, assets and other state ids (`src/_elysia/app/src/sessions/records.ts:135-184`), entity mapping feeds them into form pickers (`src/_astro/src/game/entity-options.ts:69-94`), and entity keys with no records render as hinted text rather than disappearing (`src/_astro/src/components/forms/schema-form.tsx:732-754`). Shop, Records and More Tools are reachable in Guided (`src/_astro/src/islands/GameScreen.tsx:606-629, 810-835`), and New Farm accepts seed/horizon (`GameScreen.tsx:542-569`). The verdict moved from **Not playable** to **Playable with manual fallback**.
- **What still blocks it:**
  - Frontend-fixable: no bin card or storage dashboard; Guided storage dialogs collect no arguments; move destination fields lack pickers; grain/root controls are mixed; Shop has no storage tab; status reads are Inbox prose.
  - Core dependencies: M-42-3 (prep multiplier and empty-bin enforcement are partial). No core tool is missing.
