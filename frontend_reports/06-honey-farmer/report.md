# The honey farmer (apiary only)

## Verdict
**Playable with manual fallback.** The bee tool set is now reachable: every available bee tool is exposed as a specialist action and indexed under More Tools, colony ids are collected by the universal records directory, and entity fields render as a picker or a text input instead of disappearing. The apiary still has no dedicated surface, and ids the state does not publish (apiary, hive, stand, contract) can still dead-end in Manual.

## Player loop
Establish colonies, place hives, inspect strength and mite load, feed/water/treat/requeen/split, take pollination contracts, harvest and extract honey, grade and store it, sell through honey channels, absorb winter losses and repeat.

## Required actions
- Orientation: `get_apiary_quality`, `get_bee_treatment_guard`, `manage_bees` (`inspect`), `get_observation`, `get_profit_levers`.
- Establishment: `manage_bees` (`establish`, `place`, `plan_move`), `assess_hive_siting`.
- Colony management: `manage_bees` (`feed`, `water`, `treat`, `requeen`, `split`, `reposition`), apiary upkeep.
- Pollination: `manage_bees` (`offers`, `accept_contract`, `inspect_contracts`).
- Harvest and storage: `manage_bees` (`harvest`, `extraction`, `grade`, `storage`, `forage`, `standing`).
- Sale: `sell_product` for `honey_extracted`.
- Clock: `end_phase`, `advance_one_day`.

## UX coverage
Guided Farm's catalog is still the generic crops/animals/people/market/advance set, plus a specialist action for every available tool not in it (`action-catalog.ts:624-640`); the More Tools index lists all of them (`GameScreen.tsx:816-824`). `TurnContext.records` is a bounded walk of FarmState (`records.ts:135-184`; `observation.ts:112,218`) that `entity-options.ts:69-94` maps to `<Kind>Id`, `<kind>_id` and plural pickers. The schema form renders an entity field as a select/datalist when options exist and as free text when they do not (`schema-form.tsx:676-754`). Manual still refuses to stage a required entity key with zero options (`tool-schema.ts:106-108`; `PlayScreen.tsx:217-220`).

| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Apiary quality / treatment guard / inspect | Partial - specialist read actions | Yes - colony picker; output in Inbox | Generic job only | No apiary card; colony state only as text |
| Establish / place / plan move | Partial - generic `manage_bees` dialog | Yes - colony picker; stand/contract ids typed | Generic job only | `standId`/`contract_id` have no matching record kind; no establishment preview |
| Feed / water / treat / requeen / split / reposition | Partial - one generic `manage_bees` action | Yes - colony picker, action field, full schema | Generic job only | No colony state, mite/withdrawal countdown or split readiness |
| Pollination offers / accept / inspect | Partial - read actions via More Tools | Partial - `contract_id` only typed unless a `contract` record exists | Generic job only | No pollination contract board |
| Harvest / extraction / grade / storage / forage | Partial - specialist actions | Yes - honey lot pickers from inventory | Generic job only | No honey lot, grade or storage readout |
| Sell honey | Yes - Sell product | Yes - product picker/text | Generic job only | No honey price, hold or buyer standing |
| Advance | Yes | Yes | Generic job only | None |

## Critical gaps
1. **No apiary surface.** `ApiaryState` carries colony health, mite level, honey kg, queen status, withdrawal ticks, grade, buyer standing and winter-loss fields, but none is rendered. Records shows only kind/id/label/detail and the Journal shows read output as text.
2. **Several ids are not records.** `ApiaryState` has no top-level apiary id (only `colony.id`), apiary contracts are stored under `apiaryContracts` (kind `apiaryContract`), and hive-move plans under `hiveMovePlans` (kind `hiveMovePlan`). A required field named `apiaryId`, `hiveId`, `standId` or `contractId` therefore has no picker unless another state object supplies that kind.
3. **Manual's stage gate still blocks.** `missingRequired` refuses a required entity key with zero options even though SchemaForm now renders a text input for it (`tool-schema.ts:106-108`; `schema-form.tsx:732-754`).
4. **Guided bee coverage is one generic dialog.** `missingRequiredKeys` adds only the first required key of the first `anyOf` alternative per `allOf` clause (`action-catalog.ts:419-449`), so action-specific fields of `manage_bees` are not fully expanded.
5. **The records directory is bounded.** It stops at 800 records, depth 8 and 200 entries per array (`records.ts:10-13`), so a large state can truncate apiary data before it reaches the pickers.
6. **No honey lot, grade, hold or standing view.** Oversupply and buyer standing are only visible in read-tool text; the holdings card aggregates inventory by product.
7. **No pollination offer board.** Offers and contract inspection are Inbox prose only.
8. **The Shop is reachable but generic.** Bee feed and treatment products are mixed into the all-products list; there is no apiary category (`shop-dialog.tsx:64-73,114-148`).
9. **Seed entry exists, opening scenarios do not.** New Farm has Seed, Blind seed and Horizon, but no ruleset or opening-scenario selector (`GameScreen.tsx:542-569`; `protocol.ts:516-531`).

## Recommended UX
- Add an **Apiary** card: colony rows (strength, queen, mite load, honey stores, winter risk, placement) with Inspect, Feed, Water, Treat, Requeen, Split, Move and Harvest buttons.
- Extend the records walk/entity map so apiary, hive, stand-plan and apiary-contract ids are pickable (or publish stable ids from core), and relax Manual's stage gate when the form has rendered a text input.
- Make the `manage_bees` dialog action-aware: after an action is chosen, expand all required alternatives for that action rather than the first one.
- Add a honey inventory card with grade, withdrawal hold, storage and channel price, plus a pollination offer board.
- Surface the treatment guard and withdrawal countdown in the Treat dialog.
- Add an apiary category to the Shop and an opening-scenario control to New Farm.

## Priority
P2 - the loop can now be driven through Manual/More Tools; the remaining work is apiary-specific UX and picker coverage rather than a hard blocker.

## Acceptance script
1. Start a fixed-seed 365-day session from New Farm (Seed exists; opening scenario does not).
2. Open Records and confirm colony ids (kind `colony`) are listed with copy-id.
3. Open More Tools and run `manage_bees` inspect/establish from the specialist dialog; confirm the colony field is a picker once a colony exists.
4. Feed one colony and treat another; confirm the result (mite guard, withdrawal) is readable in the Inbox text.
5. Split a colony and confirm the new colony id appears in Records after the turn.
6. Accept a pollination contract and harvest/grade/store honey; confirm `contract_id` and honey lot ids are pickable or typeable.
7. Sell honey through Sell product and confirm cash and NAV post once.
8. Confirm there is still no apiary card, and that a required entity key with no records cannot be staged in Manual (regression case).

## Core dependencies (out of scope)
- HNY-01 (no fixed-seed apiary-only margin) and HNY-03 (missing grade/standing status aliases) live in `src/farmbench` and are not re-audited here.
- `ApiaryState` has no top-level apiary id (only `colony.id`), so stable apiary/hive identity is a core state-model dependency if the UI is to offer a real apiary picker instead of text entry.

## Post-pass update
- **What changed:** The first pass said no apiary verb existed and that colony/hive/contract ids were never offered. The frontend now has the full-state records directory (`records.ts`), record-kind entity options (`entity-options.ts`), free-text fallback for unknown entity keys (`schema-form.tsx:732-754`), specialist actions for every available tool plus the More Tools index (`action-catalog.ts:624-640`; `GameScreen.tsx:816-824`), a reachable Shop (`GameScreen.tsx:609,826-835`), and seed/blind-seed entry on New Farm (`GameScreen.tsx:542-569`). The verdict moved from **Not playable** to **Playable with manual fallback**.
- **What still blocks it, frontend-fixable:** no apiary card or colony/mite/winter/grade readout; record-kind naming does not cover apiaryId/hiveId/standId/contractId; `manage_bees` fields derive only from the first required alternative per schema clause; no honey-lot or pollination-offer board; the Shop has no apiary category.
- **What still blocks it, core dependencies:** HNY-01 apiary margin and HNY-03 grade/standing aliases; a stable apiary/hive id in state if the UI is to offer a real picker rather than text entry.
