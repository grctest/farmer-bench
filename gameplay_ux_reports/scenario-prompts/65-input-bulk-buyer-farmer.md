# Input bulk buying and fuel logistics - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/65-input-bulk-buyer-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Equipment desk's Fuel card is a genuine depot readout (yard gauge, 2,000 L capacity, bulk-tier ladder, delivery estimate, machine tanks with reserve floors) and the Market desk lists input prices and shock windows, but the refuel deal shows no price, the yard cannot be restocked from the Guided form, there is no delivery queue, cash/payables strip or season comparison.

## What the prompt asks for

- **Read the market:** current quotes, base price, macro coupling, supplier tier and active shock in one honest number.
- **Fill the yard:** stock the diesel tank within its 2,000 L capacity, understand bulk tiers and the delivery fee, keep machines above reserve.
- **Stock the shed:** order fertilizer and chemicals in bulk within stock caps, with partial fills and prepaid terms shown.
- **Bridge shocks:** use inventory when prices spike or supply is rationed, without double-ordering.
- **Respect cash:** see what a purchase does to cash, payables and carrying cost before confirming.
- **Learn the strategy:** compare bulk, just-in-time, shocked and overbought years on one screen.
- Screens: Inputs tab, fuel board, yard gauge, machine tank list, input catalog, order dialog, delivery queue, shock banner, cash strip, season comparison, suggestions.
- Every fuel price names its basis and reconciles across gauge, order and work-order cost.
- A missing burn rate shows "not published", never zero use.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Market board with quote, trend, tier, shock per input | partial | partial | partial | Input prices `market-desk.tsx:726-782`; shock rows `:783-824`; `get_input_market` `markets.ts:2028-2105`; quote derivation `market-input-quote.ts:69-190` |
| Diesel quote with components and basis | partial | partial | partial | Yard quote and change note `equipment-desk.tsx:865-919`; the desk says the shock/macro split is not published (`:917-918`) |
| Yard tank gauge with capacity, incoming litres, fill-to control | partial | partial | no | Gauge and 2,000 L `equipment-desk.tsx:886-901`; capacity from `observe.ts:267-285`; incoming litres only in the refuel result (`machinery-logistics.ts:1224-1232`); no fill control |
| Yard restock verb | no | partial | no | `refuel` accepts an empty machine id for a next-morning delivery (`machinery-logistics.ts:889-896`), but the Guided form requires a machine (`action-fields.ts:459`, `:1033-1040`) |
| Bulk tier ladder with the active tier | yes | partial | no | `equipment-desk.tsx:921-943`; tiers `fuel-pricing.ts:15-19`; `refuel` description repeats them (`machinery-logistics.ts:836-840`) |
| Delivery fee and delivered estimate | yes | partial | no | `equipment-desk.tsx:944-981`; fee constant `fuel-pricing.ts:20-21`; cost helper `:42-55` |
| Machine tank list with capacity, usable, burn rate, hours to empty | partial | partial | no | `equipment-desk.tsx:986-1015`; capacity map `:440-448`; rated L/h `:487-502`; no hours-to-empty and no "no fuel tank" row |
| Machine reserve floor visible | partial | partial | no | Low-reserve badge and count `equipment-desk.tsx:880-884`, `:1006-1010`; `FuelMachineView` `protocol.ts:2935-2946` |
| Fuel-paused work orders with a refuel path | yes | partial | partial | `equipment-desk.tsx:1016-1070`; refuel prefill `:1029-1061` |
| Order dialog with tier steps, unit price, discount, fee, stock after, prepaid/cash, cap | partial | partial | no | `orderLines` shows list price, on hand, cost, cash after, delivery, shocks (`action-summary.ts:75-195`); engine result has deposit, discount, rationing (`input-market.ts:982-1018`) |
| Delivery queue with ETA, partial fill, cash posted, duplicates merged | no | partial | no | Pending stock only inside the order summary (`action-summary.ts:105-140`); no queue surface |
| Shock banner with kind, multiplier, rationing, window, inventory cover | partial | partial | partial | `market-desk.tsx:787-817`; `SupplyShockView` `protocol.ts:2809-2823`; no inventory cover |
| Cash strip: cash, payables, operating line, carrying cost | partial | partial | no | Cash header `cash-readout.tsx:9-20`; operating line `finance-desk.tsx:985`, `:1045`; no payables or carrying cost |
| Season comparison of four strategies | no | no | no | No input comparison in `season-recap.tsx:105-195` |
| Refuel deal block: per-litre, fee, total, cash after | partial | partial | no | `refuelLines` shows only tank and litres (`action-summary.ts:375-412`); the committed result reports cost and effective cents (`machinery-logistics.ts:1040-1055`) |
| Suggestions for a tier break or shock | partial | n/a | n/a | Market-event card `suggestions.ts:386`; no tier-break suggestion |
| First-use explanations for macro, tier, rationing, carrying cost | no | no | n/a | None of the four is in `glossary.ts` |

Legend: yes = a named dashboard surface fully covers it; partial = a named piece covers part of it; no = nothing in the dashboard covers it.

## Gaps

- There is no Market desk Inputs tab with a quote board: the input list is a flat price list inside the commodity market desk (`market-desk.tsx:726-782`), and the footnote defers live quotes, discounts and stock to a tool (`:773-780`).
- The yard tank has a gauge but no verb: the Guided `refuel` form requires a machine, so "fill the yard" is unreachable even though the engine supports it with an empty machine id (`machinery-logistics.ts:889-896`).
- The refuel dialog has no price at all - no per-litre quote, no delivery fee, no total, no cash after (`action-summary.ts:375-412`) - while the depot card beside it shows all three.
- No incoming-litres readout on the gauge; `pendingFuelLitres` exists in the engine (`machinery-logistics.ts:1224-1232`) but is not projected.
- No machine hours-to-empty even though capacity and rated burn are both on screen (`equipment-desk.tsx:986-1015`); a machine with no tank is silently missing rather than labelled.
- No delivery queue: scheduled fuel and input deliveries are invisible except as a due day inside another dialog.
- No payables or carrying-cost strip; the operating line lives on a different desk (`finance-desk.tsx:985`).
- The shock card shows category, severity, multiplier, rationing and end day (`market-desk.tsx:787-817`) but not the inventory that covers it, and no substitution path.
- Stock caps are engine-only (`input-market.ts:274`, `:675`); the order dialog cannot show what remains.
- No season comparison of bulk, just-in-time, shocked and overbought outcomes.
- The diesel price basis is not reconciled across the gauge, the order dialog and the work-order cost; only the gauge names its source.

## Proposed UX

- **Market desk > Inputs tab:** one board with a row per input: today's quote, trend arrow, base and macro term on expand, supplier tier, stock band, shock badge with window. A filter chip row (seed, fuel, fertilizer, chemical) keeps it to a single scroll.
- **Fuel depot card (move the Fuel card here, keep a compact strip on Equipment):** yard gauge with litres, capacity, incoming and a "fill to" control that stops at the safe maximum; the tier ladder with the active tier highlighted; delivery fee and delivered estimate that update as litres change.
- **Machine tanks:** every machine, including a "no fuel tank" row for implements; litres, capacity, usable, rated L/h and hours to empty (or "burn rate not published").
- **Order dialog:** a quantity stepper bounded by tank headroom or stock cap and cash; the deal block above Confirm shows per-litre quote, tier discount, delivery fee, total, stock after and cash after, all on one basis with the gauge.
- **Delivery queue:** rows with ETA, quantity, partial-fill state and cash already posted; a duplicate order merges visibly instead of doubling.
- **Shock banner:** kind, multiplier, rationing limit, remaining days and the inventory that covers it, with a "use inventory instead" link.
- **Cash strip:** cash, payables due, operating-line interest and carrying cost, each with a date.
- **Season comparison:** four strategy columns (bulk, just-in-time, shocked, overbought) with input cost, work completed, cash and NAV.
- **Primary flow:** map -> Market -> Inputs -> read quote -> refuel yard (gauge updates, quote basis shown) -> machine low reserve -> refuel machine -> shock banner -> decide to draw inventory -> season comparison.
- **Empty state:** "No inputs on hand. The catalog shows today's quote - buy a small lot or wait for a tier break." with the Order verb inline.

## Data and server needs

- Project pending fuel and input deliveries (`pendingFuelLitres`, `state.scheduled`) into the desk so the gauge shows incoming.
- Project stock caps (`INPUT_STOCK_CAPS`, `input-market.ts:274`) and per-product quote components from `inputMarketQuote`.
- Add a `hoursToEmpty` basis (or publish burn rate per machine) through the equipment desk view; today only dealer catalogue rates are joined in the client (`equipment-desk.tsx:487-502`).
- Carry the diesel quote basis into `refuel` previews so the dialog and the gauge agree (`action-summary.ts:375-412`).
- Project payables and carrying cost from the finance view (`finance-desk.tsx:985` shows only the operating line).
- Project season aggregates for the four strategies from engine scoring.
- Keep future quotes and the shock's internal draw out of the UI; show the published window and multiplier only.

## Accessibility

- Keyboard path: map -> Market desk -> input row -> order dialog -> confirm; the action dialog traps and restores focus (`action-dialog.tsx:137`, `:225-228`).
- Price moves carry an arrow and a word, never colour alone (`market-desk.tsx:854-858`); shock and reserve states have badges with text (`equipment-desk.tsx:880-884`).
- Units always: L, $/L, t, $/t and %, with tabular figures for money and quantities (`equipment-desk.tsx:866-878`).
- The trend chart needs a text summary and a data-table toggle; the tier ladder is already a list.
- Reduced motion removes the ticker animation; the settled quote remains. Sound is opt-in.
- 8th-grade copy; macro, tier, rationing and carrying cost explained on first use - none is in the glossary yet.
- At 360 px the order dialog stacks quantity, tier and total without horizontal scroll, the fill slider keeps a text field beside it, and Confirm is a 44 px sticky target.
- Axe serious/critical clean on the Inputs tab and the order dialog; the yard gauge's accessible name reads "yard tank 1,400 of 2,000 L, 40 L arriving", matching the visible numbers.

## Player mental model and learnability

- **Prerequisites:** prices move, inputs are used up by work, and storage has limits.
- **Likely misconception:** buying cheap is always winning. Overbuying ties up cash, hits caps and can lose to carrying cost; the season comparison must show it.
- **First success:** buying across a tier break and seeing the per-litre price drop on the receipt.
- **Teaching order:** read a quote -> fill the yard -> order a bulk input -> survive a shock -> read the cash strip -> compare strategies.
- **Safe practice:** practice mode with a small tank and cap; every order is previewed; no purchase is irreversible once delivered, but the preview is the safeguard.

## Usability risks

- **The pump price is compared with a delivered price** - prevention: every price names its basis (pump, delivered, per-litre in a work order) and the same basis reconciles across gauge, dialog and cost (`equipment-desk.tsx:872-878`); recovery: a basis toggle on the board.
- **A stale quote is used to buy** - prevention: the board marks a quote's age and refreshes before an order; recovery: the dialog shows the current quote.
- **A partial fill is read as a full order** - prevention: the delivery row states "60% filled" and the cash posted (`input-market.ts:969-980`); recovery: reorder the remainder at the current price.
- **Trust risk - a shock is assumed permanent** - prevention: the banner shows the remaining window and the inventory cover (`market-desk.tsx:813-815`); recovery: the trend view shows the reversion.
- **A disabled Order with no visible reason** - prevention: when the cap, cash or a duplicate delivery blocks it, the button says the number that blocks it; recovery: the button links to the existing delivery or the cap remaining.
- **A missing machine burn rate is read as no fuel use** - prevention: a machine without a published rate shows "burn rate not published", never 0 hours to empty; recovery: the machine log lists its last fill.

## Emotional experience and pacing

- **Before:** anticipation and a little greed - the market is a puzzle.
- **During:** focused arithmetic - comparing tiers, caps and cash.
- **After:** satisfaction when a fill lands cheap; discipline when the right move was to wait.
- **Peak and ending:** the peak is a full shed bought below the season average; the ending is the input comparison. Remove the fear of missing out: a missed tier is a lesson, not a loss state.

## Juice and feedback moments

- **Order confirmed** (level 2): the quantity rolls into the delivery queue and the total settles on its final number; reduced motion: static rows; sound: a soft ledger stamp, opt-in.
- **Delivery arrives** (level 2): the tank gauge or stock row rises to the delivered amount; reduced motion: final level; sound: a quiet pump stop, opt-in.
- **Tier break reached** (level 1): the tier row highlights with the new unit price; reduced motion: static highlight; sound: none.
- **Shock passes** (level 3): the banner closes and the season comparison records what the inventory saved; reduced motion: final card; sound: a low, clearing tone, opt-in.

## Open questions

- Can a student feel a macro signal without an economics lesson, or does the trend arrow need a short story?
- Is carrying cost a good teacher, or does it make bulk buying feel pointless?
- Should the pump premium be a real trap or only a convenience?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every fuel price names its basis and the same basis reconciles across gauge, order and work-order cost.
- [ ] The yard gauge shows capacity, incoming litres and any enforced reserve floor together.
- [ ] An order shows tier discount, delivery fee, stock after and the cap remaining.
- [ ] A partial fill or rationed order is labelled and its cash reconciled.
- [ ] A delivery posts once and the stock matches the order.
- [ ] A shock shows its window, multiplier and the inventory that covers it.
- [ ] Any value the engine does not publish - a future quote, a shock end date - shows an honest unavailable state.
- [ ] The order form uses a whole-unit stepper bounded by stock cap and cash, with the input chosen from the catalog picker.
- [ ] The order receipt - quantity, unit price, fee, total, cash line, delivery date - stays in the dialog until dismissed.
- [ ] A missing burn rate shows "not published", never zero use.
- [ ] At 360 px the order dialog has no horizontal overflow, and axe reports no serious or critical violation on the desk or dialog.

## Core dependencies (out of scope)

- Macro price coupling, supplier tiers, shock generation, rationing and fuel discount tiers are engine models (`market-input-quote.ts:69-190`, `fuel-pricing.ts:15-55`); the UI displays their outputs.
- Tank capacity, reserve, stock caps, delivery scheduling and prepaid conversion are engine rules (`machinery.ts:1464`, `input-market.ts:274`, `:899-930`).
- Cash, payables, credit interest, carrying cost and NAV are engine authority.
- If the engine does not publish a future input quote or the remaining shock window, the UI shows an honest unavailable state rather than a UI forecast.
