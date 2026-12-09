# The harvest-logistics farmer

## Verdict
Needs core work: V33-01 and V33-03 still block the persona's payoff; the frontend now lists every logistics tool in More Tools and Manual forms get record-derived cart/crew pickers, but there is no logistics board and the multi-action Guided dialogs open empty. No runtime behavior was re-probed; this pass is a frontend source review.

## Player loop
1. Read harvest readiness, scheduler slots, cart/crew records, regional contractor capacity and alerts.
2. Assign grain carts to active harvest orders to stop combine starvation.
3. Book custom crews for non-overlapping windows; compare regional contractor bookings with fixed-price crew records.
4. Set straw fate per field (bale/chop/graze) for residue and nutrient accounting.
5. Reconcile crew fees, contractor expenses, fuel/wear and harvested value into the ledger and NAV.
6. Repeat the cycle across the season and keep contractor standing intact.

## Required actions
- Orientation: `get_contractor_market`, `get_machinery_status`, `get_action_capacity`, `manage_harvest action=status`.
- Cart coordination: `manage_harvest action=cart` with an existing order, cart and capacity.
- Crew booking: `manage_harvest action=crew`, `hire_contractor` (`startDay`, `bookOnly`), `cancel_contractor_booking`.
- Standing: `get_reputation`, `get_community`.
- Straw: `manage_harvest action=straw`.
- Settlement: harvest, contractor and fuel/wear postings, NAV.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| `get_contractor_market` | More tools (read) | Yes (read-only) | Job only | No contractor capacity card |
| `manage_harvest action=status` | Listed in More tools; dialog has no controls | Partial: only `action` renders | Job only | No harvest logistics board |
| `manage_harvest action=cart` | Listed in More tools; dialog has no controls | Partial: cart id and capacity render; order id does not | Job only | No starvation view, no duplicate-assignment guard in the form |
| `manage_harvest action=crew` | Listed in More tools; dialog has no controls | Partial: crew id renders; start day, days, acres and crop id do not | Job only | No crew calendar or overlap check |
| `hire_contractor` / `cancel_contractor_booking` | `hire_contractor` renders its required service/field inputs; cancel opens empty | Yes for hire (required groups expand all keys) | Job only | No booking flow in Guided |
| `get_reputation`, `get_community` | More tools | Yes (inbox) | Job only | No standing feedback where booking happens |
| `manage_harvest action=straw` | Listed in More tools; dialog has no controls | Partial: fate renders; field id does not | Job only | No straw-fate control on the field card |
| Harvest itself | Covered (`harvest_field`) | Yes | Job only | No link from harvest to cart/crew coordination |
| Records / ids | Records dialog lists published ids | Records dialog | n/a | Contractor market capacity is not a record |

## Critical gaps
1. **No dedicated logistics surface in Guided.** The tools appear only through the specialist fallback (`src/_astro/src/game/action-catalog.ts:624-640`), and `manage_harvest` has no required argument group, so its dialog renders no action, order, cart or crew fields (`:544-561`).
2. **No coordination board.** There is nowhere to see active harvest orders, assigned carts, starvation risk, crew windows or overlap; `manage_harvest action=status` output only lands in the Manual inbox or journal text.
3. **Manual forms are partial.** Record kinds are mapped to entity option keys (`entity-options.ts:69-94` from `src/_elysia/app/src/sessions/records.ts:135-184`), so cart and crew ids can become selects when those records exist. But the generated `manage_harvest` schema is narrowed to described arguments and omits `orderId`, `fieldId`, `startDay` and `days`, so cart assignment cannot name an order, crew booking cannot set a window, and straw fate cannot name a field; no form checks crew-window overlap.
4. **Straw fate has no field-level control.** The fate value renders in Manual but the field id does not, so the call cannot be completed from the form, and core reports straw fate as unreachable/unconsumed (V33-03).
5. **Starved combines are alert-only in core (V33-01).** Even a correctly assigned cart cannot be shown to change throughput, so the UI cannot demonstrate the persona's payoff.
6. **Contractor standing is invisible at decision time.** Reputation and community tools live in the tool index, not beside the booking form.
7. **The AI cockpit is a generic job launcher.** It cannot be configured for harvest coordination or steered mid-run (`src/_astro/src/islands/AIScreen.tsx`).

## Recommended UX
1. Add a **Harvest logistics** card to Guided: active harvest orders with combine/cart assignment, starvation risk, and one-click Assign cart.
2. Add a **Crew calendar**: book, cancel and inspect crew/contractor windows with overlap prevention and price/standing shown before confirmation.
3. Put **Straw fate** on each field row (bale/chop/graze) with a residue/nutrient explanation.
4. Add a contractor market table (capacity, price, reputation) with Book and Cancel actions.
5. Keep records as the id source and extend entity mapping so order/contractor ids also become pickers.
6. After harvest, show a logistics settlement card (crew cost, fuel/wear, harvested value, net) so the coordination edge is measurable.
7. Let specialist dialogs expand optional fields and render an action selector for multi-action tools.

## Priority
P1 - High. This is a coordination persona with no coordination UI, and two High core gaps block its payoff; the frontend should be ready to surface them once core lands.

## Acceptance script
1. Start a fixed-seed 365-day farm with a harvest-ready field.
2. Open More tools and search `manage_harvest`; confirm the dialog has no controls (current) or the new logistics form after the fix.
3. In Manual, open `manage_harvest action=status`; confirm the generated form renders.
4. Open `manage_harvest action=cart`; confirm cart/crew pickers appear when records exist and the order id control is absent.
5. Open `manage_harvest action=crew`; confirm the crew picker renders and the start-day/days controls are absent, and that no overlap check exists.
6. Open `manage_harvest action=straw`; confirm the fate control renders but the field id control is absent, so the call cannot be completed from the form.
7. Harvest a field and confirm no logistics settlement card exists.
8. Open Records and confirm which cart/crew/order ids the farm publishes.
9. In the AI cockpit, launch a generic run and confirm neither persona configuration nor live coordination is possible.

## Core dependencies (out of scope)
- V33-01: cart starvation is alert-only with no activation path.
- V33-03: straw fate is unreachable and unconsumed.
- V33-02 (crew booking gates hand harvest) is reported resolved; do not re-report.
- All required tools exist in `TOOL_REGISTRY`.

## Post-pass update
- **What changed since the first pass:** Shop, Records and the More Tools index are reachable in Guided (`GameScreen.tsx:606-629`, `:810-835`), and every available logistics tool is listed through the specialist fallback (`action-catalog.ts:624-640`). Entity options now include farm-state records (`entity-options.ts:69-94`), so Manual forms can pick cart/crew/machine ids instead of pasting them; `schema-form.tsx:732-754` also renders a hinted text input for entity keys with no records. Seed/blind-seed/horizon inputs were added to both session forms (`GameScreen.tsx:552-570`, `PlayScreen.tsx:287-289`). The verdict is unchanged at **Needs core work**.
- **What still blocks it:**
  - Frontend-fixable: no logistics board or crew calendar; multi-action Guided dialogs collect no arguments; straw fate has no field control; no starvation/standing feedback at the decision point.
  - Core dependencies: V33-01 cart starvation is alert-only; V33-03 straw fate is unreachable and unconsumed.
