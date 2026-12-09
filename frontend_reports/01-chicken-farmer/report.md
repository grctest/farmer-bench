# The chicken farmer (layers / broilers)

## Verdict
**Playable with manual fallback.** A basic layer/broiler flock can be bought, fed, treated, quarantined and sold, but every poultry-specific control is Manual-only and the hatchery `place` action cannot be completed in the Manual form.

## Player loop
Buy chicks, pullets or started birds into housing, register the poultry domain, incubate and place batches, set layer lighting or force a molt, run daily feed/water/litter/brooder/egg collection, treat and vaccinate with withdrawal and standstill discipline, control predators, then sell eggs, spent hens or meat chickens and reconcile the flock against feed, bedding, health and labour costs.

## Required actions
- Orientation: `get_herd_status`, `manage_poultry` (`status`), `get_profit_levers`, `get_observation`.
- Acquisition and inputs: `buy_livestock`, `order_input`, `create_housing`.
- Hatchery and production: `manage_poultry` (`register`, `set_eggs`, `place`, `light`, `molt`).
- Daily care: `manage_livestock` (`feed`, `water`, `collect`), `manage_water`, `perform_species_chore`, `husbandry_task`.
- Health: `manage_livestock` (`treat`, `call_vet`, `report_disease`, `standstill_status`), `schedule_health_programme`, `run_herd_diagnostic`.
- Predation: `manage_predation` (`register`, `install`, `hygiene`, `status`, `dispose`).
- Sale: `process_livestock`, `send_to_processing`, `manage_livestock` (`sell`), `sell_product`.
- Clock: `end_phase`, `advance_one_day`.

## UX coverage
Manual is the full dispatcher tool browser. A form field ending in `Id` is only rendered as a picker when the matching entity list exists in `TurnContext`; otherwise an optional field is omitted and a required one cannot be staged (`observation.ts:193-212`, `schema-form.tsx:378`, `tool-schema.ts:63-73`). The AI cockpit launches a separate benchmark job; it cannot act in this session.

| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Flock status / care-due reasons | Yes - Check a herd | Yes - `get_herd_status`; `manage_poultry action=status` | Logs only | No brooder, egg or hatch counters |
| Buy birds | Yes - Buy animals | Partial - species is an `anyOf` literal picker whose sub-form emits an object, not the literal | Generic job only | No species list, price or housing-cap preview |
| Order feed/bedding | Yes - Order supplies | Partial - product id must be typed; no catalog picker | No | Shop dialog is mounted but unreachable (`GameScreen.tsx:112,760`) |
| Register / set eggs / light / molt | No | Yes - herd picker plus action select | No | Poultry lifecycle absent from Guided |
| Place hatched batch | No | No - `batchId` has no entity list and is omitted/blocked | No | Hatchery placement is a dead end |
| Feed / water / collect eggs | Yes | Yes | No | Egg vs dozen units not shown before collect |
| Species chores (brooder, litter, eggs) | No | Yes - `perform_species_chore` | No | No brooder/litter panel |
| Husbandry (bedding, clean, inspect, vaccinate, deworm) | No | Yes - `husbandry_task` | No | No task history or withdrawal warning |
| Treat / vet / disease / standstill | Partial - Treat only | Yes | No | No withdrawal or standstill countdown in the HUD |
| Health programme / diagnostic | Partial - diagnostic only | Yes | No | Programme scheduling absent from Guided |
| Predator control | No | Yes - `manage_predation` | No | No predator status or efficacy readout |
| Process / sell | Partial - Sell product | Yes - `process_livestock`, `send_to_processing`, `sell_product` | Generic job only | No price preview; processed lots invisible |
| Advance | Yes | Yes | Yes | None |

## Critical gaps
- The Guided catalog has no poultry verb: `manage_poultry` is not among the 34 definitions in `action-catalog.ts:41-337`, and the animal verbs are generic herd actions. Every lifecycle step starts in Manual.
- `manage_poultry action=place` cannot be completed in the Manual form. `batchId` is an entity key with no batch list in `TurnContext`; optional id fields with no records are omitted (`schema-form.tsx:378`) and required ones are blocked by `missingRequired` (`tool-schema.ts:63-73`).
- The Shop dialog has no opener: `shopOpen` is initialized `false` and only ever set `false` (`GameScreen.tsx:112,765,768`). Feed and bedding product ids must be typed from memory.
- There is no hatchery/incubator card, no egg/litter/brooder counters, no predator status and no care-due reason list in the HUD.
- Guided alerts are text-only; they do not carry the enabling-tool button that Manual's `AlertList` has (`journal-panel.tsx:243-259`).
- Session creation exposes no seed, ruleset, opening scenario or stance, so a fixed-seed poultry comparison cannot be launched from either start screen (`GameScreen.tsx:121-124`, `PlayScreen.tsx:160-163`).

## Recommended UX
- Add a **Poultry** card fed by `manage_poultry action=status`: flocks with age, head, hen-day production, egg units, brooder temperature, incubator batches and buttons Register, Set eggs, Place batch, Light hours, Molt, Predator hygiene.
- Add `hatchBatches` to `TurnContext` and use it as an entity option so `batchId` is a select, never a typed dead end.
- Wire the existing Shop dialog to a "Farm shop" button and make `order_input` product a catalog select in both surfaces.
- Give `buy_livestock` a real species select with head, catalog price and housing-cap preview.
- Surface withdrawal, standstill, predator efficacy and care-due reasons on the flock card, and make alert rows actionable in Guided.
- Add seed/opening-scenario controls to New Farm and Play.

## Priority
P2 - the generic flock loop works, but the hatchery placement block plus the total absence of poultry verbs from Guided keep this from feeling like a chicken farm.

## Acceptance script
1. Start a 365-day session with a fixed seed and confirm the seed appears in the header.
2. Buy 20 layers; confirm the herd appears on the board and in Holdings.
3. Open the Poultry card and run `register`, `set_eggs` (120 eggs), `light` (16 h) and `status`; confirm batch ids are listed.
4. Advance to hatch and choose `place` from the batch select; confirm the call succeeds without typing an id.
5. Feed, water and collect eggs; treat one bird and confirm the withdrawal countdown is visible before selling.
6. Register predator control, run hygiene, and confirm status shows efficacy.
7. Sell eggs and one spent hen; confirm cash and inventory post once in the journal.
8. In Manual today, confirm `manage_poultry` exists but no batch select is rendered (regression case).

## Core dependencies (out of scope)
- None: `manage_poultry`, `buy_livestock`, `manage_livestock`, `manage_water`, `perform_species_chore`, `husbandry_task`, `manage_predation`, `process_livestock`, `send_to_processing` and `sell_product` are all registered.
- Poultry economics and the fixed-seed layer/broiler margin (CHK-01) live in `src/farmbench` and are not re-audited here.
