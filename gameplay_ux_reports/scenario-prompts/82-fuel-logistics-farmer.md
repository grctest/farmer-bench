# Fuel-logistics farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/82-fuel-logistics-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The Equipment desk carries a real fuel panel: a yard diesel gauge with capacity, a delivery tier ladder with an active row, a delivery-fee and pump-premium line, a "Delivery review" block that bounds litres to headroom and refuses to invent a price, machine tank readings with usable fuel and reserve, and a generic `refuel` action. What is absent is the full logistics fantasy: no `order_diesel` action, no shock banner with window and rationing, no delivery queue with prepaid-vs-delivered reconciliation, no burn ledger and no season fuel report. Prices are honest about what is not published, which is the strongest current evidence for trust.

## What the prompt asks for

- A fuel board with yard gauge, machine tanks, usable fuel above reserve, incoming deliveries, burn forecast, work windows and shocks.
- Tier buying at the 500 L and 1,000 L breaks with one honest unit price and the delivery fee.
- Respect for the 2,000 L yard capacity, machine capacity, the 5 L unreachable reserve and any yard reserve floor.
- Delivery timing for next-morning arrival and a pump-premium comparison.
- Burn accounting: weight uplift, terrain and calibration change consumption; a dry tank pauses work.
- Shock survival: bridge a spike or rationing with inventory without paying for unfuel.
- A refuel dialog where litres clamp to usable headroom, grade defaults to season and the yard order defaults to the next tier break.
- A burn ledger and season fuel report.
- In-dialog receipts with ordered vs delivered litres and `Do another`; a rationed delivery reconciles cash to delivered litres.
- Empty and "not measured" states worded differently from zero.

## Current UX support

Legend: yes = named surface; partial = generic form/flat fact; no = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Yard tank gauge with capacity and incoming litres | partial | partial | partial | `src/_astro/src/components/game/equipment-desk.tsx:881-896` gauge; incoming/delivery rows `:699-699` |
| Delivery tier ladder with active row | partial | partial | no | `src/_astro/src/components/game/equipment-desk.tsx:916-938` percentages, not $/L per break |
| Delivery fee and pump premium shown | partial | partial | no | `src/_astro/src/components/game/equipment-desk.tsx:939-947` ¢/L lines |
| Machine tanks with usable fuel and reserve | partial | partial | partial | `src/_astro/src/components/game/equipment-desk.tsx:981-1008` |
| Machine with no fuel tank labelled | no | no | no | no such label in `equipment-desk.tsx` |
| Refuel action with litres and grade | partial | partial | partial | `refuel` at `src/_astro/src/game/action-catalog.ts:1542-1546`; field hints `:471` |
| Litres clamped to usable headroom | partial | partial | no | headroom computed `src/_astro/src/components/game/equipment-desk.tsx:458-461`; slider clamp `src/_astro/src/components/game/action-inputs.tsx:678-690` |
| Honest unavailable price | yes | partial | partial | `src/_astro/src/components/game/equipment-desk.tsx:953-974` "Cost not published" |
| Shock banner with window and rationing | no | no | no | only a price-change line `:897-914` |
| Delivery queue with prepaid vs delivered | partial | partial | partial | delivery entries `:699-706`; no rationing reconciliation |
| Burn ledger / cost per work order | no | partial | no | `src/_astro/src/components/game/equipment-desk.tsx:2055-2059` reads machine fuel per order, no ledger |
| Season fuel report | no | no | no | no fuel section in `src/_astro/src/components/game/season-recap.tsx` |
| Order diesel / next-morning arrival | no | no | no | no `order_diesel` in `src/_astro/src/game/action-catalog.ts` (grep = 0) |
| Dry tank pauses work | partial | partial | no | `src/_astro/src/components/game/equipment-desk.tsx:444-452` counts paused orders; reserve note `:977-980` |
| In-dialog receipt with `Do another` | partial | partial | partial | `src/_astro/src/components/game/action-dialog.tsx:1043-1133` generic only |
| Deal preview matching the receipt | partial | partial | no | generic `PreviewPanel` `action-dialog.tsx:516-554`; no before/after tank/cash block |

## Gaps

- `order_diesel`, `fuel_status` and `get_fuel` have zero entries in `src/_astro/src/game/action-catalog.ts`; the only purchase path is `refuel` (`:1542-1546`), which cannot express a queued next-morning delivery or a rationed load.
- The tier ladder prints a percentage discount (`src/_astro/src/components/game/equipment-desk.tsx:931-933`) but not the unit price at each break, so the player cannot see which break is cheaper per litre.
- The shock treatment is only `Diesel up N¢/L since the last quote` (`src/_astro/src/components/game/equipment-desk.tsx:897-914`) with an explicit "supply-shock and macro split behind the move is not published" - honest, but no window, multiplier or rationing limit and no inventory cover.
- The delivery review says "the engine settles the delivered price" (`:967-972`); with no arrival queue and no rationing reconciliation, the receipt cannot show ordered vs delivered litres.
- There is no burn ledger: `src/_astro/src/components/game/equipment-desk.tsx:2055-2059` reads a machine fuel figure on an order, but hours, uplift and cost per order are not itemised anywhere.
- No season fuel report exists in `src/_astro/src/components/game/season-recap.tsx`.
- Machines without a fuel tank are not labelled; the desk shows only machines that publish readings (`:981-1008`).
- A yard reserve floor is not shown; the panel renders one only if `yardCapacityL` is published (`:881-882`), and the reserve is described only for machines (`:977-980`).
- The receipt labels all lines settled (`src/_astro/src/components/game/action-dialog.tsx:984-1007`), with no ordered/delivered distinction.
- The price basis of the diesel quote is a market row (`src/_astro/src/components/game/equipment-desk.tsx:455-458`), not visibly tagged delivered vs pump in the refuel dialog.

## Proposed UX

- **Fuel board** (already partly present on the Equipment desk): keep the gauge, tier ladder and machine list, add an `Incoming` row with scheduled / in transit / delivered loads and their prepaid amounts, and a compact burn forecast in L/day beside the work-window strip.
- **Price board** as a table: 500 L and 1,000 L rows with $/L delivered at each break, the delivery fee and the pump price with its basis; mark the row the current order sits in with a word ("this fill").
- **Refuel dialog** reusing `ActionDialog` and `GameInputControl`: litres stepper/slider clamped to usable headroom with "Fill usable" default, grade select defaulted to season, and a yard order defaulted to the next tier break. Show cash before/after, tank before/after, tier reached, fee and total in the review step.
- **Shock banner** on the board: multiplier, rationing limit, remaining window and inventory cover, each labelled estimate where projected; if the engine does not publish a shock end date, say "window not published" rather than forecasting.
- **Burn ledger** as a table over existing work orders (hours, litres, uplift, cost), opened from the Equipment desk with a text summary - no new desk.
- **Season fuel report** as a section of the existing Season Recap dialog, not a new screen.
- **Receipt**: ordered vs delivered litres, unit price with components, fee, total prepaid and tank reading after; a rationed load's receipt reconciles cash to delivered litres and shows `Do another`.
- **Reused building blocks**: Office dialog, Shop, Records, More Tools, plan queue, suggestions, inbox, farm map, holdings, crew panel, weather, action dialog, schema-driven forms, entity pickers, AI cockpit.

## Data and server needs

- Publish `order_diesel` in the Guided Farm catalog with litres, grade and delivery-day defaults; expose delivered vs prepaid litres and the rationing outcome in the result details so the receipt can itemize them.
- Publish the unit price at each tier break and the price basis (`$/L delivered`, `$/L pump`) in `FuelDeskView` (`src/_elysia/app/src/protocol.ts:3361`).
- Publish shock multiplier, rationing limit, window end and inventory cover, or mark each "Not published" as today's Equipment desk already does for the macro split.
- Publish per-work-order burn (hours, litres, uplift, cost) in the work-order view; only publish a season fuel report if the engine keeps the underlying history.
- Mark machines with no fuel tank explicitly rather than omitting them from `fuel.machines`.
- Server views pass through the standard redaction layer (`src/_elysia/app/src/redact.ts:47-95`); supplier and dealer identities stay published names, never private contact data.

## Accessibility

- Keyboard: Equipment desk → yard/machine row → refuel dialog → confirm; focus trapped and restored (`src/_astro/src/components/game/office-dialog.tsx:643`).
- Reserve, shock, rationing and tier carry an icon and a word; the gauge has a numeric text equivalent.
- Units always: L, $/L, hours, %, tabular figures; `tabular-nums` already used in the gauge block (`src/_astro/src/components/game/equipment-desk.tsx:957-972`).
- Burn ledger is a table with a text summary; reduced motion stops gauge fill (`src/_astro/src/styles/global.css:216`); sound opt-in.
- 360 px: board and dialog fit one column; the tier table scrolls inside itself; 44 px stepper and confirm targets; axe clean.
- Empty vs not-measured: "No fuel on hand" and "tank reading not published" are worded differently, never `0 L`.

## Player mental model and learnability

- **Prerequisites:** engines burn fuel, tanks have a size, and prices differ by where you buy.
- **Likely misconception:** a litre is a litre - pump, delivered and burned prices are the same. Name each basis on the price board and reconcile in the burn ledger.
- **First success:** fill the yard across a tier break and start a work window with fuel to spare.
- **Teaching order:** gauge → fill a machine → buy a yard load → time a delivery → watch burn → survive a shock.
- **Safe practice:** practice mode with a small tank; every order previewed; a dry tank pauses work rather than destroying it.

## Usability risks

- **The pump price is compared with a delivered price** - prevention: every price names its basis and the same basis reconciles across gauge, dialog and order cost; recovery: a basis toggle.
- **The reserve is assumed usable** - prevention: the gauge shades the reserve and the fill control stops at the usable line (`:977-980`); recovery: the dry-order warning explains it.
- **Trust risk: a partial delivery is read as full** - prevention: the queue row says "60% delivered" and the cash line matches; recovery: reorder the remainder.
- **A shock price is assumed permanent** - prevention: the banner shows the window and cover, or says the window is unpublished; recovery: the trend view shows reversion when published.
- **A tank reading of `0 L` is shown when not measured** - prevention: distinguish empty from "not published" in words; recovery: the next status read fills it.
- **Order is disabled with no visible reason** (no cash, tank full, no machine) - prevention: write the reason under the button; recovery: link to the fix (sell a lot, fill a machine).

## Emotional experience and pacing

- **Before:** stewardship and a touch of worry - the fleet depends on this.
- **During:** calm arithmetic; decision surfaces stay at level 1.
- **After:** relief when the delivery lands and the window starts.
- **Peak and ending:** the peak is a dry-tank recovery that saves a work window; the ending is the season fuel report. Remove busywork: gauge and tier ladder make each decision quick.

## Juice and feedback moments

- **Yard tank fills** (level 2): the gauge rises to the delivered litres and the tier label settles; reduced motion: final level; sound: quiet pump stop, opt-in.
- **Delivery arrives** (level 2): the queue row flips to delivered and prepaid converts; reduced motion: static row; sound: low truck-door thunk, opt-in.
- **Tier break reached** (level 1): the ladder row highlights with the new unit price; reduced motion: static highlight; sound: none.
- **Dry-tank recovery** (level 3): the paused work order resumes and the burn ledger continues; reduced motion: final state; sound: warm engine catch, opt-in.

## Open questions

- Should the yard reserve floor be a hard rule, a soft warning or a player preference?
- Is a delivery fee best shown per load or folded into $/L?
- How much burn detail (uplift, terrain, calibration) is teachable before it is noise?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every fuel price names its basis and reconciles across purchase, tank and work order.
- [ ] The yard gauge shows capacity and incoming litres; the reserve is labelled.
- [ ] The tier ladder shows unit price at each break and the delivery fee.
- [ ] A machine with no fuel tank is labelled, not silently exempt.
- [ ] A delivery posts once and the tank matches delivered litres, including a partial load.
- [ ] A dry tank pauses work and recovery resumes the same order.
- [ ] Unpublished values show an honest unavailable state, never a forecast.
- [ ] No raw tool name, JSON or product id appears; every litre carries its unit and every price its basis.
- [ ] Litres are bounded by headroom with a default and the slider stops safely with a reason.
- [ ] The board and dialog render at 360 px without horizontal overflow and pass axe clean.
- [ ] A test names the behaviour: an over-capacity order is clamped with the reason, and a rationed delivery posts cash for delivered litres only.

## Core dependencies (out of scope)

- Fuel pricing, discount tiers, delivery cost, supply shocks and rationing are engine models.
- Tank capacities, reserve, burn, uplift and dry-order pausing are engine rules.
- Prepaid expense, cash, inventory lots and NAV are engine authority.
- A UI forecast of a future price or shock end is explicitly out of scope; show "Not published" instead.
