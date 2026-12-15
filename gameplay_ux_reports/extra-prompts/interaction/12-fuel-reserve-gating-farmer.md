# Fuel reserve, delivery and gating - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/interaction/12-fuel-reserve-gating-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine burns diesel from real tanks, enforces the 5 L reserve by pausing dry orders, prices bulk deliveries and posts fuel expense, and the Machinery desk now carries a real Fuel card, but the refuel form is still an unbounded generic schema form with no tier ladder, delivery-day quote or reconciliation, and no burn forecast or automation draw reaches the player.

## What the prompt asks for

- **Burn is physical:** each operation draws litres from a real tank, and the draw shows on the machine.
- **Reserve is respected:** the reserve is a floor that gating and refuelling actually use, or the UI says it is not enforced.
- **Dry tanks gate work:** a work order pauses with a refuel action instead of silently running dry.
- **Delivery is priced:** a refuel order is quoted with delivery cost, posted to the ledger, and lands on the right day and tank.
- **Costs reconcile:** posted fuel cost matches litres burned times the delivered price.
- **Bulk economics are learnable:** the player can compare a small buy with a bulk buy and see the discount and cash effect.
- The **Fuel card** on the Machinery desk: yard tank gauge with capacity, machine tanks, reserve line, burn forecast and delivered price with tier.
- The **refuel dialog:** litres slider with exact field, tier ladder with the selection highlighted, delivery fee, total and arrival day.
- The **pause card:** order, machine, "tank at reserve - 5 L", refuel action and resume note.
- The **cost reconciliation strip** and the empty state "No fuel in stock. Refuel to keep machines working."
- Crew and automation visibility: paused-for-fuel orders, idle hands, and whether automation draws are in the forecast.
- Accessibility: printed litres, a labelled reserve line, currency and per-litre units, percent-and-dollar savings, a gauge word, a typed litres field and an announced tier radio group.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Fuel card with yard tank, delivered price and tier ladder | yes | no | no | `equipment-desk.tsx:814-908`; data from `observe.ts:253-289` through `FuelDeskView` (`protocol.ts:2884-2900`) |
| Machine tanks in litres with usable fuel | yes | partial | no | `equipment-desk.tsx:941-970`; per-machine `fuelL`, `reserveL`, `usableFuelL` (`protocol.ts:2903-2910`); dossier gauge `equipment-desk.tsx:1249-1275` |
| Reserve drawn as a line on the gauge | no | no | no | Gauge gets percent only (`equipment-desk.tsx:843-855`); reserve is caption plus badge (`937-940`, `961-965`) |
| Burn forecast for the day | no | no | no | Only rated L/h joined from the dealer catalog (`equipment-desk.tsx:442-457`); no per-day forecast |
| Litres input bounded, unit-labelled, defaulted | partial | partial | no | `action-fields.ts:1033-1044` (min 1, step 1, L, quick 100/500/1000) and `2840-2856` (defaults to missing-to-full); no max |
| Tier ladder as an announced radio group | no | no | no | Tiers render as a static list with a "this fill" mark (`equipment-desk.tsx:876-898`) |
| Pre-commit refuel quote with total and day | partial | partial | no | Dry run is supported (`registry.ts:234-246`), but the preview prints raw detail keys (`action-dialog.tsx:506-520`, `preview-details.ts:26-71`); delivery day appears only after ordering |
| Refuel receipt with tank, litres, price and day | partial | partial | no | Generic receipt stage (`action-dialog.tsx:883-960`); it shows at most four `*Cents` lines and no delivery-day sentence |
| Dry-tank pause card with refuel chip | partial | partial | no | Fuel card lists up to 4 paused orders with a Refuel button (`equipment-desk.tsx:404-411`, `971-1025`); Work Orders shows the reason without a chip (`work-orders-desk.tsx:137-139`) |
| Cost reconciliation strip | no | no | no | `ticket-reconcile.ts` is used only by the settlement desk (`settlement-desk.tsx:277-278`) |
| Bulk versus small comparison | partial | no | no | Full-fill estimate at the active tier only (`equipment-desk.tsx:909-936`) |
| Contamination stamp and leak receipt | no | no | no | Engine gates and leak settlement exist (`fuel-pricing.ts:85-127`, `224-243`); no fuel surface shows them |
| Automation draws included in the forecast | no | no | no | Automation log is separate (`equipment-desk.tsx:367`, `2419-2474`); no fuel draw per rule |
| Crew idle because of fuel | partial | no | no | Paused orders appear in Crew > Work Orders (`GameScreen.tsx:1118-1122`) with no fuel grouping or idle-hands line |
| Empty-state honesty | partial | no | no | "No diesel in the yard tank. Order a delivery..." (`equipment-desk.tsx:1026-1031`); the card itself disappears when `fuel` is absent (`814`) |
| AI run shows litres before/after and gating outcome | no | no | no | Run detail lists tool names only (`RunDetail.tsx:667-668`) |

Legend: yes = the mode has a working surface for this; partial = raw data or a generic form exists but not the described experience; no = nothing renders it.

## Gaps

- The litres field has no maximum even though the tank's free capacity is on hand: `action-fields.ts:1033-1044` sets min/step/unit but no max, while `context.machines` carries `fuelTankL`/`fuelCapacityL` (`protocol.ts:2978-2981`); overflow is only discovered from `TANK_OVERFILL` after dispatch (`machinery.ts:646-700`).
- The refuel dialog has no tier ladder, price or delivery day as controls: the only input is the source select (`action-fields.ts:1043`), and the tier ladder lives read-only on the Fuel card (`equipment-desk.tsx:876-898`).
- The delivery day is never stated before commitment: `delivery.dueDay` is produced in the result (`machinery-logistics.ts:1160-1205`) but the receipt stage only renders `*Cents` keys (`action-dialog.tsx:896-905`).
- There is no burn forecast and no automation draw line: the Fuel card lists rated L/h (`equipment-desk.tsx:957-959`) but not today's burn, while automation rules are enumerated elsewhere (`equipment-desk.tsx:361-367`).
- The reserve is enforced by the engine (`machinery.ts:1470`, `1571-1591`) and orders pause dry (`machinery-system.ts:599-608`), but the gauge does not draw the reserve and the Fuel card's caption is the only explanation (`equipment-desk.tsx:937-940`).
- The paused-order block is capped at four rows and depends on `context.workOrders` carrying `pausedReason` (`equipment-desk.tsx:404-411`); the machine dossier names the reserve pause (`machine-dossier.ts:562-567`) yet offers no resume action.
- No fuel-cost reconciliation: posted cost (`machinery.ts:1415-1448`) is never compared with litres burned times the delivered price in the UI.
- Fuel lot grade, contamination and leak settlements (`fuel-pricing.ts:85-127`, `224-243`) never reach a fuel surface; the only contamination card is the sprayer's (`sprayer-hygiene-card.tsx`).
- `FuelDeskView` omits delivery ETA, pending deliveries, burn forecast, lot grade, contamination share and cash-after (`protocol.ts:2884-2910`).
- `refuel` has no dedicated guided flow: `action-catalog.ts:1520-1524` maps it to the generic dialog like any schema tool.

## Proposed UX

- **Fuel card stays first on Machinery**, but reads as a tank, not a stat block: "Yard 420 / 2,000 L - diesel $1.35/L delivered - today's burn 90 L" with a horizontal gauge whose labelled reserve tick reads "safety floor 5 L", a word state (Full / Low / Reserve / Empty) and the litre value in the accessible name.
- **Machine rows**: each row keeps `tank 38 / 120 L - usable 33 L`, adds the reserve tick and a burn line ("~4.2 L/h rated - about 7 h of work"), and links to its paused order.
- **Refuel dialog**: litres field first (bounded to free capacity, default missing-to-full), then the tier ladder as a radio group ("No tier", "2% from 500 L", "5% from 1,000 L") with the next boundary stated in litres and the saving in both percent and dollars; source stays a two-option select with the pump premium spelled out; delivery day is a read-only line ("arrives morning of day 52").
- **Review strip before confirm**: `600 L x $1.33/L delivered = $798`, split into base, delivery fee and tier discount, with cash after and the tier that was applied; the same numbers carry into the receipt.
- **Receipt**: "Ordered 600 L at $1.33/L delivered - $798 posted - arrives day 52" plus yard litres before -> after, with "Order more" / "Done".
- **Pause card** above the chore menu when any order is held: "Held: out of fuel - combine C-2 at the 5 L reserve. Order #WO-14 keeps its place." with "Refuel C-2" and "Wait for delivery (day 52)".
- **Reconciliation strip** under the machine list: litres burned, price used, posted cost, and a match tick or a mismatch warning that opens the ledger line and the delivery receipt.
- **Empty state**: "No fuel in stock. Refuel to keep machines working." with a delivery action, never a bare 0.
- **Primary flow**: notice the Fuel card -> choose litres -> see the tier ladder and total -> confirm -> receipt -> a paused order resumes and the yard gauge settles to the new level.

## Data and server needs

- Extend `FuelDeskView` (`protocol.ts:2884-2910`) with `pendingDeliveries`, `burnForecastL`, `automationDrawL`, `cashAfterCents` and a per-machine `ratedBurnLPerHour`.
- Add lot-level fuel quality (`grade`, `contaminationSharePct`, `lotId`) from `fuel-pricing.ts` so the card can stamp a contaminated lot instead of hiding it.
- Publish the reconciliation triple (litres burned, delivered price, posted cents) from the fuel posting path (`machinery.ts:1415-1448`) as a read-only projection.
- Carry leak and cleanout settlement lines into the journal projection so a cash drop is attributable (`fuel-pricing.ts:224-243`).
- Expose the delivery schedule (`scheduleFuelDelivery`, `machinery-logistics.ts:1288-1360`) as a read on `TurnContext`, not only as a result of a refuel call.
- Keep the reserve constant and tier ladder engine-owned; the UI renders them and never recomputes a discount.

## Accessibility

- Gauge: `aria-valuetext` must read "420 L of 2,000 L, Low" - the same numbers and word a sighted player sees - and the reserve is a named marker, not a shade.
- Tier ladder: arrow-navigable radios with the active tier announced and the saving spoken as "5 percent, $42".
- Prices: currency and per-litre unit on every figure; tabular figures so a changing quote does not shift.
- Keyboard: litres field first, arrow keys across the tier radios, Escape closes and returns focus to the Refuel chip; the paused-order Refuel button is reachable without opening the dialog if the order is on screen.
- 360 px: gauge list and tier ladder stack in one column, steppers and radios are 44 px, axe clean with the dialog open.
- Reduced motion: gauges snap with no sloshing; the "at reserve" chip is text plus icon, never colour alone.

## Player mental model and learnability

- **Prerequisites:** machines need diesel and diesel costs money; a work order can be held without being cancelled.
- **Likely misconception:** "Fuel is a display stat." The machine row draining and the pause card must show a physical input, not a percentage badge.
- **First success:** ordering a delivery, seeing the litres land, and watching a paused order resume.
- **Teaching order:** tank -> burn -> reserve -> pause and refuel -> delivery price and bulk tier, each revealed when it first has content.
- **Safe practice:** practice mode with a cheap order that runs dry, so the pause and refuel loop happens with no real consequence.

## Usability risks

- **A work order dispatches on an empty tank** - prevention: the pause card and the dry gate before dispatch (`machinery-system.ts:599-608`); recovery: the refuel chip keeps the order's place.
- **The reserve reads as a dead number** - prevention: draw it on the gauge and explain "the safety floor you shouldn't burn past"; recovery: the caption states that the engine enforces it.
- **The litres field accepts more than the tank holds** - prevention: max from free capacity with the tank-after preview; recovery: inline overflow warning before dispatch.
- **Trust risk: the quote differs from the charge** - prevention: the receipt cites the same base, fee, tier and total as the review; recovery: a quote-versus-posting compare row.
- **An empty tank reads as a bare 0** - prevention: the word "Empty" plus the delivery ETA; recovery: the refuel action and the scheduled delivery.

## Emotional experience and pacing

- **Before:** mild worry about the price and the tank.
- **During:** the rhythm of buying well and keeping the crew moving.
- **After:** control - you know what fuel cost and why.
- **Peak and ending:** the peak is a well-timed bulk delivery that keeps harvest running; the ending is a season fuel recap with litres, average price and spend. Remove the feeling of being nickelled by invisible costs.

## Juice and feedback moments

- **Refuel lands** (level 2): the yard gauge fills to its new level with the litre count settling in words; reduced motion: instant fill; sound: liquid pour, opt-in.
- **Dry-tank pause** (level 1): the machine row gains a reserve marker and a refuel chip; reduced motion: static; sound: none.
- **Bulk tier crossed** (level 2): the ladder highlights the new tier and the total updates with the saving; reduced motion: static highlight; sound: soft click, opt-in.

## Open questions

- Is the reserve best left as a hard engine gate, or should the player be able to override it at a cost?
- Does the tier ladder read better as three explicit buy options than as a radio group over one litres field?
- How much diesel price volatility should be shown ahead of delivery before bulk buying becomes a real decision rather than a rounding error?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A work order does not dispatch on an empty tank; it pauses with a refuel action and resumes after fuel.
- [ ] Each operation's tank draw matches the litres reported, and the machine row shows the tank after.
- [ ] A refuel order posts its quoted delivered cost and lands the litres on the stated day and tank.
- [ ] The posted fuel cost reconciles with litres burned and the delivered price, or the mismatch is shown.
- [ ] The reserve is drawn on the gauge and stated as an enforced floor.
- [ ] The litres input is bounded by free capacity, unit-labelled and defaulted; the tier is a radio group and the delivery day is read-only.
- [ ] The review shows litres, price, tier saving, delivery fee, total, cash after and delivery day; the receipt appears in-dialog after ordering.
- [ ] At 360 px the dialog stacks without overflow, targets are 44 px, and axe is clean for serious/critical issues with it open.
- [ ] A test names the gate: a dry tank pauses the order instead of dispatching it, and it resumes only after litres land.

## Core dependencies (out of scope)

- Burn rates, tank capacities, the reserve constant, delivery pricing and bulk tiers are engine-owned; the UI displays them.
- Fuel gating in dispatch and fuel-cost posting are engine behaviours; the UI mirrors the outcome.
- Ledger postings for fuel, leaks and cleanout are the engine's authority; receipts cite them.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
