# Input and fuel bulk buying - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/65-input-bulk-buyer-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Market desk lists input prices with stock and the Equipment desk shows machine fuel levels, and the engine ships yard-tank refuelling with bulk tiers, pump premium, supplier shocks and rationing, but there is no yard gauge, machine burn list, tiered order dialog, delivery queue, shock banner, cash strip with payables or four-strategy season comparison.

## What the prompt asks for

- **Read the market:** current quotes, their base price, macro coupling, supplier tier and active shock in one honest number.
- **Fill the yard:** stock the diesel tank within its 2,000 L capacity, understand bulk tiers and the delivery fee, and keep machines above reserve.
- **Stock the shed:** order fertilizer and chemicals in bulk within stock caps, with partial fills and prepaid terms shown.
- **Bridge shocks:** use inventory when prices spike or supply is rationed, without double-ordering.
- **Respect cash:** see what a purchase does to cash, payables and carrying cost before confirming.
- **Learn the strategy:** compare bulk, just-in-time, shocked and overbought years on one screen.
- Screens: Inputs tab, fuel board, yard tank gauge, machine tank list, input catalog, order dialog, delivery queue, shock banner, cash strip with payables, season comparison.
- Never hide the delivery fee inside the per-litre price, a partial fill, quote versus settled purchase, or a shock that changed the price since the board was read.
- Accessibility: keyboard path, arrow plus word for price moves, units (L, $/L, t, $/t, %), table toggle, reduced motion and explained jargon.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Market board with quote components, trend, tier and shock | partial | partial | no | Input price rows (`market-desk.tsx:560-602`) from quotes and inventory; derivation exists (`market-input-quote.ts:66-180`); no components, tier or shock per row |
| Yard tank gauge: litres, 2,000 L capacity, incoming, fill-to | no | partial | no | Yard state only appears in the `refuel` result (`machinery-logistics.ts:1032-1046`, `:1441`); no gauge component |
| Machine tank list: litres, capacity, burn rate, hours to empty | partial | partial | no | Equipment desk fuel percentage gauge (`equipment-desk.tsx:775-783`); no burn rate or hours; the no-tank reason is in `refuel` (`machinery-logistics.ts:916-928`) |
| Tiered order dialog: steps, discount, delivery fee, stock after, cap | no | partial | no | Generic `ActionDialog` over `order_input` (`action-dialog.tsx:133-198`); tiers in engine (`input-market.ts:259-272`; `machinery-logistics.ts:836`) |
| Delivery queue: ETA, partial fill, cash posted, duplicate merge | no | partial | no | Scheduled input deliveries exist (`input-market.ts:1048-1140`; `observe.ts:294-296`); no queue view |
| Shock banner: kind, multiplier, rationing limit, window, cover | partial | partial | no | Market events board with spike multiplier (`market-depth.tsx:762-806`); supply-shock engine; no inventory cover |
| Cash strip: cash, payables, interest, carrying cost | partial | partial | no | `FinanceView` carries cash, debt, operating line and NAV only (`protocol.ts:629-634`); Finance desk |
| Four-strategy season comparison | no | no | no | Generic season recap (`season-recap.tsx:50`) |
| Preview with components, discount, fee, stock after, cash after | partial | yes | no | `ActionDialog` renders engine preview details (`action-dialog.tsx:249-382`); ticket helpers (`settlement-preview.ts`) |
| Units, tabular money, trend text | partial | partial | no | Money formatting in price rows (`market-desk.tsx:581-596`); no table toggle for the trend view |

Legend: yes = the requirement is fully available in that surface; partial = a named piece is available but the core of the requirement is missing; no = nothing in that surface supports it.

## Gaps

- There is no Inputs tab with a fuel board. The Market desk has one flat "Input prices" card (`market-desk.tsx:560-602`), and the yard tank is never displayed.
- `fuelLadder` (`input-plan.ts:610-678`) is written and unused, so the climb of fuel prices is not shown anywhere.
- The yard gauge is absent even though `refuel` returns `yardOnHandL` and `yardCapacityL` (`machinery-logistics.ts:1430-1445`) and enforces the 2,000 L tank with next-morning delivery on shortfall (`:1032-1046`).
- Machine tanks show a percentage but not capacity, burn rate or hours to empty; implements with no tank are only explained after a failed refuel (`machinery-logistics.ts:916-928`).
- No order dialog that names tier steps (500 L, 1,000 L), the 2% and 5% discounts, the delivery fee, stock after and the cap remaining.
- No delivery queue: scheduled deliveries are state (`input-market.ts:1048-1140`) but never listed, so a duplicate order is not visibly merged.
- The shock banner is a generic market-event list; it does not say the price multiplier, rationing limit, remaining window or which inventory covers it.
- No cash strip with payables or carrying cost: `FinanceView` is four numbers (`protocol.ts:629-634`).
- No season comparison of strategies, so overbuying cannot be shown to lose to carrying cost.
- Price basis is not named: pump, delivered and work-order per-litre prices are all just "money" in different places.
- Glossary has no macro, tier, rationing or carrying-cost entries.

## Proposed UX

- **Market desk > Inputs tab** with a compact cash strip on top: cash, payables due with dates, operating-line interest and carrying cost, each a chip that opens the Finance drawer.
- **Fuel board**: today's diesel quote with a basis label ("pump", "delivered", "in a work order"), the tier break shown as a step line, and a change arrow with a word.
- **Yard tank gauge**: a horizontal tank with litres, capacity (2,000 L), incoming litres and a fill-to slider that stops at the safe maximum; a yard reserve floor appears only if the engine enforces one.
- **Machine tank list**: one row per machine with litres, capacity, burn rate and hours to empty; a machine with no tank is labelled "no fuel tank" rather than silently exempt; a fill button opens the refuel action preselected.
- **Input catalog**: rows per fertilizer and chemical with quote, stock on hand, cap remaining, a shock badge if any, and an Order button.
- **Order dialog**: quantity with tier steps, unit price, tier discount, delivery fee, total, stock after, prepaid or cash, cap remaining and the cash after; the confirm restates the effective per-unit cost including the fee.
- **Delivery queue**: rows with ETA, quantity, partial-fill state and cash already posted; a duplicate order is merged with a link, not doubled.
- **Shock banner**: the shock kind, price multiplier, rationing limit, remaining window and the inventory that covers it, with a "use inventory" shortcut.
- **Season comparison**: four columns (bulk, just-in-time, shocked, overbought) with input cost, work completed, cash and NAV.
- **Primary flow:** map -> office -> Market -> Inputs -> read the quote -> fill the yard within capacity -> order a bulk input at a tier -> preview -> confirm -> delivery queue -> stock arrives -> use it in a work order -> shock banner -> compare strategies at season end.
- Empty state: "No inputs on hand. The catalog shows today's quote - buy a small lot or wait for a tier break." with both verbs.

## Data and server needs

- An inputs/fuel slice in `DeskViews` (`protocol.ts:929-963`) for the yard tank (on hand, capacity, incoming), machine tanks and the input catalog with quotes, stock and caps.
- Quote components (base, macro, supplier tier, shock, rationing) from `inputMarketQuote` (`market-input-quote.ts:66-180`), each labelled with its price basis.
- Payables, operating-line interest and carrying cost from the finance observation, or an extended `FinanceView` (`protocol.ts:629-634`).
- Delivery queue rows from `state.scheduled` input and fuel deliveries (`input-market.ts:1048-1140`) with ETA, quantity, fill state and posted cash.
- Shock window, multiplier, rationing limit and substitutes from `supply-shocks.ts`.
- Four-strategy comparison aggregates from engine scoring; the UI must not reconstruct them from a single season.
- Extend `PreviewResult.details` for refuel and input orders with yard after, stock after, tier discount, delivery fee and cash after.

## Accessibility

- Keyboard path: office dialog -> Market -> Inputs -> row -> dialog -> review -> confirm; focus trapped and restored (`office-dialog.tsx:305`; `action-dialog.tsx:64`).
- Price moves carry an arrow and a word, never colour alone; shock and cap states have icons.
- Units always: L, $/L, t, $/t, %, with tabular figures for money and quantities.
- The trend chart has a text summary and a data-table toggle.
- Reduced motion removes the ticker animation; the settled quote remains. Sound is opt-in.
- 8th-grade copy with first-use explanations for macro, tier, rationing and carrying cost.

## Player mental model and learnability

- **Prerequisites:** prices move, inputs are used up by work, and storage has limits.
- **Likely misconception:** buying cheap is always winning. Overbuying ties up cash, hits caps and can lose to carrying cost; the season comparison must show it.
- **First success:** buying across a tier break and seeing the per-litre price drop on the receipt.
- **Teaching order:** read a quote -> fill the yard -> order a bulk input -> survive a shock -> read the cash strip -> compare strategies.
- **Safe practice:** practice mode with a small tank and cap; every order is previewed; nothing is irreversible once delivered, but the preview is the safeguard.

## Usability risks

- **The pump price is compared with a delivered price** - prevention: every price names its basis and the same basis reconciles across gauge, dialog and cost; recovery: a basis toggle on the board.
- **A stale quote is used to buy** - prevention: the board marks a quote's age and refreshes before an order; recovery: the dialog shows the current quote.
- **A partial fill is read as a full order** - prevention: the delivery row states "60% filled" and the cash posted; recovery: reorder the remainder at the current price.
- **Trust risk: a shock is assumed permanent** - prevention: the banner shows the remaining window and the inventory cover; recovery: the trend view shows the reversion.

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

## Core dependencies (out of scope)

- Macro price coupling, supplier tiers, shock generation, rationing and fuel discount tiers are engine models; the UI displays their outputs.
- Tank capacity, reserve, stock caps, delivery scheduling and prepaid conversion are engine rules.
- Cash, payables, credit interest, carrying cost and NAV are engine authority.
- If the engine does not publish a future input quote or the remaining shock window, the UI shows an honest unavailable state rather than a UI forecast.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): workspace tabs; ~75 code sentences.
- **Still open:**
  - There is no Inputs tab with a fuel board. The Market desk has one flat "Input prices" card (`market-desk.tsx:560-602`), and the yard tank is never displayed.
  - `fuelLadder` (`input-plan.ts:610-678`) is written and unused, so the climb of fuel prices is not shown anywhere.
  - The yard gauge is absent even though `refuel` returns `yardOnHandL` and `yardCapacityL` (`machinery-logistics.ts:1430-1445`) and enforces the 2,000 L tank with next-morning delivery on shortfall (`:1032-1046`).
  - Machine tanks show a percentage but not capacity, burn rate or hours to empty; implements with no tank are only explained after a failed refuel (`machinery-logistics.ts:916-928`).
  - No order dialog that names tier steps (500 L, 1,000 L), the 2% and 5% discounts, the delivery fee, stock after and the cap remaining.
  - No delivery queue: scheduled deliveries are state (`input-market.ts:1048-1140`) but never listed, so a duplicate order is not visibly merged.
  - The shock banner is a generic market-event list; it does not say the price multiplier, rationing limit, remaining window or which inventory covers it.
  - No cash strip with payables or carrying cost: `FinanceView` is four numbers (`protocol.ts:629-634`).
  - No season comparison of strategies, so overbuying cannot be shown to lose to carrying cost.
  - Price basis is not named: pump, delivered and work-order per-litre prices are all just "money" in different places.
  - Glossary has no macro, tier, rationing or carrying-cost entries.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
