# The fuel-logistics farmer

## Verdict
**Playable with manual fallback** - refuel, diesel ordering, machinery status, and shock reads all exist, but there is no fuel gauge, no tank/reserve view, and no refuel action anywhere in Guided Farm.

## Player loop
- Orient before a work window: machine tanks, usable fuel above reserve, yard diesel lots, pending deliveries, burn demand, and shock warnings.
- Buy diesel in bulk at 500 L / 1,000 L tier breaks, or pay the pump premium when delivery would miss the window.
- Keep the yard tank above reserve, refuel machines before they draw the 5 L unreachable reserve, and avoid dry-order pauses.
- Account for terrain/calibration and machine-weight uplift on burn, then compare delivered cost against stockout delay.
- Complete several refill/delivery/burn cycles and a dry-tank recovery within 365 days.

## Required actions
- Reads/orientation: `get_machinery_status`, `get_input_market`, `get_supply_shocks`, `get_action_capacity`, `get_observation`.
- Purchase/delivery: `refuel` (no machine id = yard delivery), `refuel` (machine id = machine fill), `order_input` for diesel, `cancel_input_order`.
- Work/burn: work orders that consume machine hours, `end_phase`, `advance_one_day`.
- Money checks: `get_finance`, `get_upcoming_obligations`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
| --- | --- | --- | --- | --- |
| Yard/machine fuel levels | No | No dedicated view | Partial | `get_machinery_status` output is inbox prose |
| Refuel yard or machine | No | Yes (`refuel` form: machine, litres, source, grade) | Partial | Guided has no refuel action or fuel target |
| Order diesel | Yes (`order_input` only) | Yes | Partial | No price/tier quote before ordering |
| Bulk tier / delivery fee comparison | No | No | Partial | Only visible in tool result text |
| Supply shock warning | No | Yes (`get_supply_shocks` inbox) | Partial | No alert card in either UI |
| Machine condition | No (Guided board has no machinery) | Yes (Holdings card) | Partial | No fuel or tank data beside it |
| Pending delivery | No | Partial (finance/observation only) | Partial | No delivery queue view |
| Dry-tank/stalled work recovery | No | Partial (generic alerts) | Partial | No actionable low-fuel alert in Guided |
| Fixed-seed replay | No | No | Yes | Human creation exposes only blind seed |

AI note: `/ai` can run an autonomous model with the same tools and seed, but it cannot load this persona prompt, continue this session, or show per-turn fuel decisions beyond logs and a transcript link.

## Critical gaps
1. **No fuel gauge anywhere.** `TurnContext` never projects `observation.fuel`; the Holdings card shows machine condition but not tank level, yard level, reserve, or low-reserve count. The Guided HUD is fields/herds/buildings/weather only.
2. **`refuel` is absent from Guided Farm.** It is not in `action-catalog.ts`. In Manual the form does expose machine, litres, source, and grade, but there is no Guided path and no target picker in the game layer.
3. **No purchase decision support.** `get_input_market` and `get_machinery_status` are Manual-only reads whose output is prose/raw JSON in the inbox. There is no tier ladder, delivery fee, pump premium, or "delivery beats stockout" comparison before an order.
4. **Shock cover is invisible until you look for it.** `get_supply_shocks` is not surfaced in a card or alert; fuel price multipliers and rationed supply only appear if the player knows to run the read.
5. **The Shop dialog cannot open.** `shopOpen` is never set true, so the "inputs" tab (and its product browser) is unreachable; `order_input` must be found in the chore list.
6. **No low-fuel action path.** Alerts may mention reserve, but the Guided AlertsTab is plain text with no `enablingTool` chip, and there is no one-click Refuel.
7. **No fixed-seed entry in human sessions.** The API accepts `seed`, but Guided/Manual creation only offers blind seed, so price tiers and shocks cannot be replayed deliberately.

## Recommended UX
- Add a **Fuel card** to Guided (and the Manual left rail): yard litres/capacity, per-machine tank and reserve, low-reserve count, pending delivery, current diesel quote, tier breakpoints, delivery fee, and shock multiplier. Actions: Refuel yard, Refuel machine, Order diesel.
- Add `refuel` to Guided with a machine picker (or "yard tank"), integer litres, source (yard/pump), and grade; show the quote and delivery fee before confirm.
- Surface `get_supply_shocks` as an alert banner with the affected products and a link to the order form.
- Make low-fuel alerts actionable in both UIs (chip to `refuel`).
- Open the Shop dialog from a visible "Shop" button, defaulting the inputs tab to diesel.
- Add a seed field to human session creation.

## Priority
**P1** - the persona can be played in Manual, but the entire fuel state is invisible in the UI and Guided has no refuel path. The Fuel card plus a Guided refuel action is the smallest slice that makes the strategy legible.

## Acceptance script
1. Start Guided Farm (365 days) and look at the HUD/board: no fuel, tank, or machinery row exists.
2. Open Manual mode, run `get_machinery_status`, and read the inbox: tank/yard figures are prose, not controls.
3. Search `refuel`, fill `litres=600` with no machine id (yard), submit, then `order_input` with the diesel product and a 1,000 L quantity.
4. Advance a day and re-run `get_machinery_status`: the delivery/yard change is only visible in the inbox text.
5. Run a work order that burns fuel, then attempt a dry-tank recovery; confirm the only guidance is generic alert text.
6. Open `/ai`, launch `ai` + `mock` + seed `1`; confirm there is no persona selector and no live fuel view.

## Core dependencies (out of scope)
- No core tool is missing: `refuel`, `order_input`, `get_machinery_status`, `get_input_market`, and `get_supply_shocks` all exist in `src/farmbench`.
- Known core issues from the scenario notes (not frontend fixes): F1 work-order fuel burns at `DIESEL_PRICE_CENTS_PER_L * fuelMultiplier` while purchase uses `dieselQuoteCentsPerL`; F2 `refuel` bypasses rationing; F3 `refuel` uses a second cash authority.
