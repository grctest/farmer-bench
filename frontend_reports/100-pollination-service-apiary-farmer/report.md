# The pollination-service apiary (colonies rented out, no honey)

## Verdict
Playable with manual fallback: contract offers, acceptance, and colony placement run through Manual `manage_bees` with free-text ids, while Guided Farm has no apiary action and the AI cockpit only launches whole-run jobs.

## Player loop
Establish and keep living colonies, review seasonal pollination offers, accept a contract that reserves colonies onto a grower's field, brief and place the hives at bloom, collect the pollination fee, inspect or cancel contracts, and repeat across the tick and year boundary without double-crediting a contract. On-farm pollination contribution is forgone while colonies are rented out, so the player trades one benefit for another.

## Required actions
- Orient: `get_observation`, `get_apiary_quality`, `get_field_status`.
- Colony work: `manage_bees` actions `establish`, `split`, `feed`, `treat`, `requeen`.
- Contracts: `manage_bees` actions `offers`, `accept_contract`, `inspect_contracts`, `cancel_contract`.
- Placement: `assess_hive_siting`, `manage_bees` actions `plan_move`, `place`.
- Outcome: `plant_field`/`harvest_field` on a bloom crop, `get_contract_terms`, `get_contract_settlement`.
- Advance: `end_phase`, `advance_one_day`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Apiary chores | None — animals group routes to `manage_livestock`, which rejects bees | Yes — `manage_bees` | Job only | No apiary verb group; no hive or colony card |
| Contract offers | None | Yes — `manage_bees action=offers` | Job only | Offers appear only as Inbox text; no table of offer id, field, hives, fee, window |
| Accept contract | None | Yes — `fieldId` has a picker; `offerId` and hive count are typed | Job only | No offer picker, no fee preview, no colony availability check |
| Inspect contracts | None | Yes — `inspect_contracts` | Job only | No active-contract board or settlement due-day display |
| Cancel / release colonies | None | Attempted through `manage_bees`, but core does not route `cancel_contract` (F100-02) | Job only | No cancel action in the UI and the core path is broken |
| Colony placement | None | Yes — `assess_hive_siting`, `plan_move`, `place` | Job only | No bloom map, drift exposure, or hive placement view |
| On-farm pollination contribution | None | Indirect through harvest result | Job only | No "hives required vs placed" or pollination-factor display |
| Booking-fee fallback | None | Raw result only | Job only | No no-delivery booking-fee line |
| Animals shop | Unreachable | Unreachable | n/a | `ShopDialog` has no trigger (`GameScreen.tsx:112`) |

## Critical gaps
1. **`manage_bees` is a flat, unguided form.** The tool declares no input schema, so the registry generates one from fallback argument keys: a free-text `action` string (no enum) plus every common id field at once (`registry.ts:390-425`; `input-schema-fallbacks.ts:1413-1431`). There is no per-action grouping, no conditional fields, and no hint of which ids belong to which action; action names must be known from outside the UI.
2. **No apiary contract board.** Offers, active contracts, reserved colonies, fee, and settlement due day are never assembled; the player reads raw Inbox entries.
3. **No colony/hive view.** Colony count, placement, splits, health, and drift exposure have no visual surface.
4. **No bloom/pollination view.** The yield contribution of rented or placed hives cannot be seen, nor can the spray-during-bloom risk.
5. **Guided Farm cannot do bees at all.** The animals group calls `manage_livestock`, and the language map already knows bees must use apiary tools (`language.ts:29`).
6. **Cancellation is impossible.** `cancel_contract` is not in the core apiary routing set (F100-02), so colonies cannot be released from a contract.
7. **The animals Shop tab cannot be opened**, so apiary livestock purchasing has no catalog path.

## Recommended UX
- Add an **Apiary** verb group to Guided Farm backed by existing `manage_bees` actions: Inspect, Establish, Split, Feed, Treat, Requeen, Offers, Accept contract, Inspect contracts, Cancel, Plan move, Place.
- Add a **Pollination contracts** board: offers table (offer id, grower/field, hives, fee per hive, window, due day), active contracts with reserved colony ids, and accept/inspect/cancel buttons.
- Add a **Hive & colony** card: colony count, location, health, split readiness, drift exposure, and a placement action against a selected field.
- Add a **Bloom card** for fields: crop, bloom stage, hives required vs placed, pollination factor, and spray-hive risk with a warning.
- Declare a proper `manage_bees` action schema (or add a frontend form override with an action dropdown and per-action fields) so the form is not raw key/value.
- Add `contractId`, `standPlanId`, `colonyId`, and `offerId` entity pickers.
- Fix the Shop trigger and populate the animals tab.

## Priority
- **P1:** structured `manage_bees` form and the contracts board; the strategy is unplayable without knowing action names and offer ids.
- **P1:** bloom/hive card and apiary Guided verbs.
- **P2:** colony history and year-boundary contract ledger.

## Acceptance script
1. Start a 365-day farm. In Guided Farm, try "Feed a herd" on an apiary herd. Confirm the apiary error code is returned and no bee action is offered.
2. Open Manual mode and select `manage_bees`. Confirm the form shows a free-text `action` field plus a flat list of common fields (offer id, hive count, contract id, colony id, field id, stand plan id) with no action dropdown or per-action grouping.
3. Enter `action=offers` and submit. Confirm offers appear only in the Inbox.
4. Enter `action=accept_contract`; choose a field from the field picker and type the offer id and hive count by hand. Confirm the fee is not previewed and colony availability is not checked in the UI.
5. Run `inspect_contracts`. Confirm there is no active-contract board and no settlement due-day card.
6. Attempt `cancel_contract`. Confirm the core path does not route it and colonies are not released.
7. Run `assess_hive_siting`, `plan_move`, and `place`. Confirm no hive or bloom view exists.
8. Plant a pollination-dependent bloom crop and harvest it. Confirm the pollination contribution is not displayed anywhere.
9. Confirm the Shop's animals tab cannot be opened.

## Core dependencies (out of scope)
- **F100-02:** `cancel_contract` is not in the `invokeApiaryTool` routing set, so the public `manage_bees` tool cannot cancel or release colonies. Needs a `src/farmbench` fix.
- Any missing hive-density/sensitivity row or calibrated fee override for a flower contract must be confirmed at its core owner.
