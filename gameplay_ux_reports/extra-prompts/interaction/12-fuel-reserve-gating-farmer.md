# Fuel reserve, delivery and gating - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/interaction/12-fuel-reserve-gating-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine already burns diesel from real tanks, gates dispatch at a 5 L reserve, prices bulk deliveries and posts leak costs, but the dashboard shows only a fuel-percent gauge and a schema-generated `refuel` form, so the tank, the reserve, the tier ladder and the dry-tank pause are invisible to the player.

## What the prompt asks for

- **Burn is physical:** each operation draws litres from a real tank, and the draw shows on the machine.
- **Reserve is respected:** the reserve is a floor that gating and refuelling use, or the UI says it is not enforced.
- **Dry tanks gate work:** a work order pauses with a refuel action instead of silently running dry.
- **Delivery is priced:** a refuel order is quoted with delivery cost, posted to the ledger, and lands on the right day and tank.
- **Costs reconcile:** posted fuel cost matches litres burned times the delivered price.
- **Bulk economics are learnable:** the player can compare a small buy with a bulk buy and see the discount and cash effect.
- The **Fuel card** on the Machinery desk: yard tank gauge with capacity, machine tank list, reserve line, burn forecast, delivered price per litre with tier.
- The **refuel dialog:** litres slider with exact field, tier ladder (2% at 500 L, 5% at 1,000 L) with the selection highlighted, delivery fee, total and arrival day.
- The **pause card:** order, machine, "tank at reserve - 5 L", refuel action and resume note.
- The **cost reconciliation strip** and the empty state "No fuel in stock. Refuel to keep machines working."
- Crew and automation visibility: which orders are paused for fuel, which hands are idle, and whether automation draws are in the forecast.
- Accessibility: printed litres, a labelled reserve line, currency and per-litre units, percent-and-dollar savings, a gauge word, a typed litres field and an announced tier radio group.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Yard tank level and capacity | no | no | no | The observation publishes `yardDieselL` and machine reserves (`observe.ts:228-255`) against a 2,000 L yard tank (`machinery.ts:1455`); `TurnContext` has no fuel projection and no component shows it |
| Machine tank in litres with a reserve line | partial | partial | no | `MachineView` carries `fuelTankL`, `fuelCapacityL`, `fuelPct` (`protocol.ts:1043-1045`); the dossier renders the percent gauge only (`equipment-desk.tsx:775-787`) and the 5 L reserve (`machinery.ts:1460-1461`) is never drawn |
| Burn forecast for the day | no | no | no | Only a nights-left estimate for power assets (`equipment-desk.tsx:1524-1570`, `power-plan.ts:234-265`); no per-operation burn forecast |
| Delivered price per litre and tier | no | no | no | Tiers, delivery fee and base price exist (`fuel-pricing.ts:15-23`); no UI reads them |
| Pre-commit refuel quote | no | partial | no | `refuel` is a schema form (`action-dialog.tsx:65-146`); the quote (`discountRate`, `discountCents`, `delivery`) is returned only after the call (`machinery-logistics.ts:1416-1444`), and preview refuses it as dry-run unsupported (`manager.ts:717-724`) |
| Refuel receipt with day and tank | partial | partial | no | Tool details land in the inbox (`manager.ts:168-192`); there is no Fuel card or receipt view |
| Dry-tank pause card with refuel chip | no | no | no | The engine pauses the order (`machinery-system.ts:604`); `resumeStep` maps `paused_operator` to "resumes automatically after repair" (`machine-dossier.ts:514-516`) |
| Cost reconciliation strip | no | no | no | Ledger postings are skipped from dashboard records (`records.ts:15-27`), so fuel expense lines never reach the UI |
| Contamination and leak honesty | no | no | no | Engine exit gates and leak settlement exist (`fuel-pricing.ts:101-121`, `224-237`); no surface shows a stamp or a leak |
| Bulk buy comparison | no | no | no | No quote comparison exists anywhere |
| Empty state for no fuel | no | no | no | No fuel stock surface exists to have an empty state |

Legend: yes = the mode has a working surface for this; partial = raw data or a generic form exists but not the described experience; no = nothing renders it.

## Gaps

- The Equipment desk's only machine-fuel surface is the percent gauge in the dossier (`equipment-desk.tsx:775-787`); litres, capacity and reserve are dropped even though the protocol carries two of the three.
- `TurnContext.desks.equipment` carries the grain dryer's fuel rate and gallons (`protocol.ts:1003-1007`) but nothing for machines or the yard tank, so diesel is the one fuel system with no desk.
- The `refuel` tool quotes tiers, delivery fee and arrival day only in its result (`machinery-logistics.ts:1276-1364`, `1416-1444`); it has no dry run, unlike finance tools that accept `dry_run` (`finance.ts:1024-1030`).
- A dry-tank pause is mis-explained: `paused_operator` reads "resumes automatically after repair" (`machine-dossier.ts:514-516`) even when the pause reason is `machine refuel - tank dry` (`machinery-system.ts:604`).
- `FUEL_RESERVE_LOW` is published as a notice (`machinery-system.ts:2344-2371`) but no dashboard surface renders notices, so the reserve warning is silent.
- The helper `fuelLadder` (`input-plan.ts:609-680`) is defined and never called, so the diesel price ladder is dead code.
- The Power panel's fuel line (`equipment-desk.tsx:1537-1555`) is generator reserve, not machine diesel; without a Fuel card the two read as the same number.
- Tank leaks are settled at 850c/L containment plus 1,200c/L cleanup (`fuel-pricing.ts:191-237`) but no journal line, receipt or tank condition explains the cash drop.
- Inbox entries are capped at 50 (`manager.ts:883`), so an old refuel receipt - the only record of a delivery - disappears.

## Proposed UX

- **Fuel card, Machinery desk, first card:** a header "Yard tank 420 / 2,000 L · diesel $1.35/L delivered · today's burn 90 L". Below it a horizontal yard gauge with the reserve line labelled "safety floor 5 L", a compact machine list (machine id, "tank 38 / 120 L - usable 33 L", a low chip), and a footer with the next delivery ("day 52, 600 L") or "no delivery scheduled".
- **Refuel dialog:** litres slider plus an exact number field; the tier ladder as a radio group ("No tier", "2% from 500 L", "5% from 1,000 L") with the active tier highlighted and the next tier's gap in plain words ("110 L more unlocks 5%"). Below it: product price per litre, delivery fee per litre, discount in dollars, total, and "arrives morning of day 52". Primary button "Order 600 L - $798".
- **Quote strip before confirm:** `600 L × $1.33/L delivered = $798`, with base price, fee and discount as separate line items so the arithmetic is inspectable.
- **Pause card:** when an order is paused for fuel, a card above the chore menu reads "Held: out of fuel - Combine C-2 at the 5 L reserve. Order #WO-14 keeps its place." with a primary "Refuel C-2" chip and a secondary "Wait for delivery (day 52)".
- **Machine row:** each machine in the dossier shows "38 / 120 L (32%) - usable 33 L", the reserve tick, the current grade ("winter"), and the catalog litres per hour when reported.
- **Reconciliation strip:** after each phase, "Burned 90 L × $1.33 = $119.70 posted · ledger line 812" with a match tick, or a mismatch line naming both numbers.
- **Bulk compare:** a small two-column quote for 400 L and 1,000 L showing dollars, percent and cash after, so the tier is a decision rather than a number.
- **Empty state:** "No diesel in the yard tank. Order a delivery; it arrives on day 52." with an Order button.
- **Primary flow:** open the Fuel card -> read tank, price and burn -> order 600 L -> the quote shows tier and arrival -> confirm -> the delivery appears as pending with its day -> the tank lands next morning -> a machine pauses at reserve -> the pause card refuels it -> the order resumes.

## Data and server needs

- Project the observation's `fuel` section (`observe.ts:228-255`) into `TurnContext`, e.g. `desks.equipment.fuel = { yardDieselL, yardCapacityL, quoteCentsPerL, machines: [{ machineId, fuelL, reserveL, usableFuelL, lowReserve, alertCode }], lowReserveCount }`.
- Add `reserveL` and `usableFuelL` to `MachineView` beside `fuelTankL`/`fuelCapacityL` (`protocol.ts:1043-1045`), plus a burn estimate per operation if the engine publishes one.
- Expose scheduled fuel deliveries from `state.scheduled` - currently skipped from records (`records.ts:15-27`) - with `{ id, dueDay, dueYearIndex, litres, amountCents, tank }`.
- Expose paused work orders with `{ orderId, machineId, pausedReason, pausedDay, resumeConditions }` instead of `readonly unknown[]` (`protocol.ts:1200`).
- Add a `refuel` dry run (or quote-only mode) returning litres, price, fee, tier, total and arrival day before commit; the tool already computes all of it (`machinery-logistics.ts:1276-1364`).
- Expose a bounded fuel posting view `{ litres, priceCentsPerL, postedCents, ledgerId }`; the ledger is engine state and currently unreachable from the dashboard.
- Carry the diesel lot's grade and contamination stamp (`fuel-pricing.ts:63-70`) on the inventory row so the UI can warn instead of guessing.
- No new route is needed: `GET /api/sessions/:sessionId` already returns `context` (`routes/sessions.ts:58-62`); this is a projection change.

## Accessibility

- Gauges print litres and capacity as text next to the bar; the reserve is a labelled line, never only a shade.
- Prices carry the currency and a per-litre unit; tier savings show both percent and dollars.
- Fuel level is never colour-only: the gauge pairs its bar with a word (Full, Low, Reserve, Empty) and a number.
- The litres field accepts typed values, and the tier ladder is a real radio group whose selected tier is announced.
- The pause card's refuel chip is keyboard reachable and focus returns to the order after the dialog closes.
- Reduced motion snaps gauges to their new level; no sloshing animation is needed for meaning (`global.css:216-226` already disables the rise/stamp animations).
- Copy explains the reserve as "the safety floor you shouldn't burn past" and the grade as "winter diesel starts in the cold".

## Player mental model and learnability

- **Prerequisites:** the student knows machines need fuel and that fuel costs money.
- **Likely misconception:** fuel is a display stat. The draining machine row and the pause card must show it as a physical input, not a percentage.
- **First success:** ordering a delivery, watching the tank land, and resuming one paused order.
- **Teaching order:** tank -> burn -> reserve -> pause and refuel -> delivered price -> bulk tier, each introduced the first time it has content.
- **Safe practice:** practice mode where a dry tank pauses a cheap order with no other consequence, and where a refuel can be abandoned before confirmation.

## Usability risks

- **A work order runs on an empty tank** - prevention: dispatch gating plus a pause card; recovery: the refuel chip and the order's preserved queue position.
- **The reserve is a dead number** - prevention: draw it on the gauge and explain it; since the engine enforces it (`machinery.ts:1558-1573`), say so; recovery: the low-reserve notice appears in the journal.
- **The quote differs from the charge** - prevention: the same quote lines appear in the dialog and the receipt; recovery: a compare view showing quote vs posting with the difference.
- **Trust risk: a percent gauge looks like a full tank** - prevention: litres and capacity always shown, with "usable" separated from the reserve; recovery: open the machine rows.

## Emotional experience and pacing

- **Before:** a little worry about the price and the tank.
- **During:** the satisfying rhythm of buying well and keeping the crew moving.
- **After:** control - you know what fuel cost and why.
- **Peak and ending:** the peak is a well-timed bulk delivery that keeps the harvest running; the ending is a season fuel recap showing litres, average price and spend. Remove the feeling of being nickelled by invisible costs.

## Juice and feedback moments

- **Refuel lands** (level 2): the yard gauge fills to its new level with the litres counting in words; reduced motion: instant fill; sound: liquid pour, opt-in.
- **Dry-tank pause** (level 1): the machine row shows a reserve marker and a refuel chip, no more; reduced motion: static; sound: none.
- **Bulk tier crossed** (level 2): the ladder highlights the new tier and the total updates with the saving; reduced motion: static highlight; sound: soft click, opt-in.

## Open questions

- Should the reserve be a hard gate or a soft warning the player can override?
- Is the tier ladder best shown as a slider or as three explicit buy options?
- How much price volatility should the player see ahead of delivery to make bulk buying a real decision?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A work order does not dispatch on an empty tank; it pauses with a refuel action and resumes after fuel.
- [ ] Each operation's tank draw matches the litres reported, and the machine row shows the tank after.
- [ ] A refuel order posts its quoted delivered cost and lands the litres on the stated day and tank.
- [ ] The scheduler's posted fuel cost reconciles with litres burned and the delivered price, or the mismatch is shown.
- [ ] The reserve is either enforced by gating or clearly labelled as a recommended floor.

## Core dependencies (out of scope)

- Burn rates, tank capacities, the reserve constant, delivery pricing and bulk tiers are engine-owned (`machinery.ts`, `fuel-pricing.ts`); the UI displays them.
- Fuel gating in dispatch and fuel-cost posting are engine behaviours (`machinery-system.ts`); the UI mirrors the outcome.
- Ledger postings for fuel, leaks and cleanout are the engine's authority; receipts cite them.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - The Equipment desk's only machine-fuel surface is the percent gauge in the dossier (`equipment-desk.tsx:775-787`); litres, capacity and reserve are dropped even though the protocol carries two of the three.
  - `TurnContext.desks.equipment` carries the grain dryer's fuel rate and gallons (`protocol.ts:1003-1007`) but nothing for machines or the yard tank, so diesel is the one fuel system with no desk.
  - The `refuel` tool quotes tiers, delivery fee and arrival day only in its result (`machinery-logistics.ts:1276-1364`, `1416-1444`); it has no dry run, unlike finance tools that accept `dry_run` (`finance.ts:1024-1030`).
  - A dry-tank pause is mis-explained: `paused_operator` reads "resumes automatically after repair" (`machine-dossier.ts:514-516`) even when the pause reason is `machine refuel - tank dry` (`machinery-system.ts:604`).
  - `FUEL_RESERVE_LOW` is published as a notice (`machinery-system.ts:2344-2371`) but no dashboard surface renders notices, so the reserve warning is silent.
  - The helper `fuelLadder` (`input-plan.ts:609-680`) is defined and never called, so the diesel price ladder is dead code.
  - The Power panel's fuel line (`equipment-desk.tsx:1537-1555`) is generator reserve, not machine diesel; without a Fuel card the two read as the same number.
  - Tank leaks are settled at 850c/L containment plus 1,200c/L cleanup (`fuel-pricing.ts:191-237`) but no journal line, receipt or tank condition explains the cash drop.
  - Inbox entries are capped at 50 (`manager.ts:883`), so an old refuel receipt - the only record of a delivery - disappears.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
