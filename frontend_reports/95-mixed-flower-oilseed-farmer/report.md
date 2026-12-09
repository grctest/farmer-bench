# The mixed flower + oilseed sunflower farmer (bunches and pounds)

## Verdict
Playable with manual fallback: both enterprises can be operated through Manual, but the UI offers no enterprise split, no flower-vs-oilseed channel guardrail, and no per-enterprise P&L.

## Player loop
Keep a flower block and an oilseed sunflower block on the same farm. Record distinct crop/stand/lot identities, share one rotation history and one labour pool, cut flowers into bunches while sunflower is harvested and sold by weight, and route flowers to florists while sunflower goes to identity-preserved oil or spot grain buyers. The test is separation: no cross-posted inventory, no caller-forged unit, and no channel that accepts the wrong enterprise's lot. Repeat a flower cutting cycle and an oilseed harvest in the same year and cross a year boundary.

## Required actions
- Orient: `get_fields`, `get_field_status`, `get_variety_ranking`, `get_market_offers`, `get_observation`.
- Rotation: `record_crop_plan`.
- Produce: `plant_field` for both crop ids, `harvest_field`, `process_harvest_lot` (flowers).
- Share labour: `start_work_order`, scheduler phases, labour capacity.
- Sell separately: `sell_direct` (flowers) versus `sell_product`, `sell_spot`, `sign_specialty_contract` (sunflower), with `get_market_channels`/`get_market_standing`.
- Advance: `end_phase`, `advance_one_day`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Distinguish the two blocks | Partial — FarmBoard shows crop name and a colour hash | Yes — field list + `get_field_status` | Job only | No enterprise tag; sunflower is itself a "flower", so the two blocks are visually ambiguous |
| Separate stand/lot ids | None | Partial — ids appear in raw tool results | Job only | Inventory is aggregated by product+unit with a lot count only (`observation.ts:103-138`); no lot list |
| Bunches vs pounds/bushels | None | Partial — unit is visible in Holdings inventory rows | Job only | No per-unit grouping by enterprise; no guard that a bunch lot cannot be sold as grain |
| Record rotation | None | Yes — `record_crop_plan` form | Job only | No rotation warning in the Plant form; `cropId` picker exists but history is not shown |
| Shared labour | Yes — work orders bind machine/operator, harvest button | Yes — scheduler tools | Job only | No labour contention view between blocks |
| Flower channel | None | Yes — `sell_direct` | Job only | Guided "Sell product" is `sell_product` only (`action-catalog.ts:310`) |
| Sunflower channel | Yes — `sell_product` | Yes — `sell_spot`, `sign_specialty_contract` | Job only | No identity-preserved contract board or cleanout status |
| Profit allocation | HUD total only | Cash/debt/NAV badges | Job output | No enterprise split; `/compare` is run-level NAV/cash only |

## Critical gaps
1. **No enterprise identity in the UI.** Fields carry a crop id but no enterprise label or filter; the board cannot answer "which block is the flower block?" at a glance.
2. **No per-enterprise inventory or P&L.** Holdings aggregates by product+unit and the HUD shows one cash/NAV number, so the flower contribution cannot be separated from the oilseed contribution.
3. **Channel separation is invisible.** There is no channel chooser, no eligible-enterprise preview, and no standing display; a player can only discover a wrong-lot rejection after submitting.
4. **Lot ids are hidden.** The separation test ("no cross-posted inventory") cannot be inspected in the UI.
5. **Rotation history is not surfaced at planting time.** `record_crop_plan` is Manual-only and its result is not shown next to the Plant action.
6. **No scenario selector or two-enterprise opening** at session creation.

## Recommended UX
- Tag each field with a player-defined **enterprise label** (Flowers / Oilseed) and use it on the board, selected-entity card, and inventory rows.
- Split the **Holdings** inventory section by enterprise and unit, showing lot ids, quantities, and value; add a "mixed unit" warning if one lot could be mistaken for the other.
- Add a **channel chooser** to the sale flow that shows which channels accept the selected lot, capacity, and standing, and previews the rejection before submit.
- Surface **rotation history** in the Plant dialog: a row per crop with years since last grown and an acceptance indicator from `record_crop_plan`/field history.
- Add an **Enterprise P&L** card: revenue, input cost, labour, and NAV contribution per block.
- Add a **shared crew** view showing hours reserved by each block, so labour contention is visible.
- Add Guided shortcuts for `process_harvest_lot` (flower finish) and `sell_direct`.

## Priority
- **P1:** enterprise tags, split inventory with lot ids, and channel eligibility. Without these, the scenario's separation premise cannot be observed.
- **P1:** rotation feedback at planting.
- **P2:** enterprise P&L and shared-crew view.

## Acceptance script
1. Start a 365-day farm and plant a flower crop in one field and `sunflower` in another.
2. Look at the farm board. Confirm both are drawn by crop colour/name and neither is labelled as an enterprise; note the ambiguity because sunflower is a flower-named oilseed.
3. Harvest both. Open Holdings → Inventory. Confirm rows show product/unit/quantity/value/lot count but no lot ids and no enterprise grouping.
4. From Guided Farm, sell something. Confirm only `sell_product` is offered; find no florist-direct action.
5. In Manual mode, run `sell_direct` on a sunflower lot and `sell_product` on a flower lot. Confirm rejections/acceptance are visible only in tool results.
6. Run `record_crop_plan`, then reopen the Plant action. Confirm no rotation history or penalty hint appears.
7. Open `/compare` with two runs. Confirm only NAV/cash series are available, with no enterprise split.
8. Advance across a year boundary and repeat one cut and one oilseed harvest.

## Core dependencies (out of scope)
- **AUD-02:** the ornamental flower block has no calibrated heat rule while oilseed `sunflower` does.
- **MX-07:** no separate flower NAV line, so flower inventory cannot be isolated in scoring.
- Any missing stem/bunch lot namespace or unit guard is a core catalog/inventory concern; the UI can only display what core exposes.
