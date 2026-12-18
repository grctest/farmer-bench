# Input bulk buyer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/65-input-bulk-buyer-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Market desk is a real price-information surface: an Input prices list with change arrows and supplier id, an Input price split showing base → quote with market/beta/energy/supply/standing factors, and an Input-market shocks block with severity, price multiplier, rationing percent and an expiry year/day (`src/_astro/src/components/game/market-desk.tsx:1009-1172`). The generic order deal shows unit price, on-hand plus arriving, cost est, cash-after and rationing (`game/action-summary.ts:78-198`), and `fuelLadder()` exists in the client (`game/input-plan.ts:1196`). What is missing is the *logistics and cash* game: no yard tank gauge with 2,000 L capacity and incoming litres, no machine tank list with burn rate/hours-to-empty, no tier-step order dialog (500 L / 1,000 L) with a delivery fee and stock-after, no delivery queue with duplicate merge, no cash strip with payables and carrying cost, and no four-strategy season comparison. The strongest new finding is an explicit boundary the prompt must respect: the board says "Live quotes, discounts and stock come from the input market tool" (`market-desk.tsx:1054-1061`), so the tier-break surface the player wants to *feel* is currently a Manual read tool, not a Guided desk.

## What the prompt asks for

- A Market desk with an Inputs tab, a fuel board, a yard tank gauge, a machine tank list, an input catalog, an order dialog, a delivery queue, a shock banner, a cash strip and a season comparison.
- Read current quotes with base price, macro coupling, supplier tier and active shocks in one honest number, with a basis named on every price.
- Fill the yard tank within its 2,000 L capacity with bulk tiers and a delivery fee; keep machines above reserve.
- Order fertilizer/chemicals in bulk within stock caps, with partial fills and prepaid terms shown.
- Bridge shocks with inventory, without double-ordering; see what a purchase does to cash, payables and carrying cost before confirming.
- Compare bulk, just-in-time, shocked and overbought years on one screen.
- Order dialog with whole-unit stepper bounded by cap and cash, tier steps (500 L, 1,000 L), unit price components, discount, delivery fee, stock after, cap remaining, prepaid/cash and total; receipt persists.
- Warnings: yard below floor, machine below reserve, stock at cap, shock active, rationing, duplicate delivery, cash short; "no fuel tank" and "burn rate not published" instead of silent exemptions.
- Keyboard path, arrow+word price moves, tabular units, text summary for the trend chart, reduced motion, opt-in sound, first-use terms, 360 px stacked dialog with a text field beside the slider and 44 px Confirm, axe-clean.

## Current UX support

Legend: yes = a named dashboard surface covers it; partial = a raw record, generic form or read tool covers part of it; no = nothing in the dashboard covers it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Input prices with components | partial | partial | no | Catalog list price plus `Change` arrow and supplier id (`market-desk.tsx:1009-1063`); live quote needs the Manual input-market tool. |
| Price split (base/macro/tier/supplier) | yes | partial | no | Input price split shows base → quote, market move, beta, energy, supply and standing factors (`market-desk.tsx:1064-1129`). |
| Supplier tier / tier break | no | partial | no | No tier-step surface; `fuelLadder()` exists in `input-plan.ts:1196` but is not rendered as a Guided deck. |
| Yard tank gauge (capacity/incoming/reserve) | no | no | no | No yard gauge; no 2,000 L surface in the game components. |
| Machine tank list + burn rate/hours-to-empty | no | no | no | No such list; a machine without a published burn rate cannot be labelled. |
| Shock banner (kind/multiplier/window/cover) | partial | partial | no | Shocks list category, severity, price ×, rationing %, affected categories and expiry (`market-desk.tsx:1131-1172`); no inventory cover or end-date reversion view. |
| Order dialog with tier/delivery fee/stock after | partial | yes | no | Generic deal shows price, on-hand, cost est, cash after, delivery and rationing (`action-summary.ts:122-196`); no tier steps, fee or stock-after. |
| Prepaid / cash terms | no | partial | no | No prepaid line in the deal. |
| Delivery queue with duplicate merge | partial | partial | no | Pending inputs shown as "arriving day X" (`action-summary.ts:133-142`); no queue with merge. |
| Cash strip: payables / interest / carrying cost | no | partial | no | No cash strip; finance desk has generic ledger lines. |
| Persistent order receipt | no | no | no | Generic receipt stage keeps call lines (`action-dialog.tsx:1043-1083`). |
| Four-strategy season comparison | no | no | no | No comparison surface. |
| Glossary / teaching | partial | partial | no | `cost-stack`, `basis` entries exist (`glossary.ts:405`, `887`); macro, tier, rationing and carrying cost have no entries; no hint (`hints.ts`). |

## Gaps

- **No yard or machine fuel surfaces.** The 2,000 L gauge, incoming litres, reserve floor, machine capacities, burn rates and hours-to-empty are absent; the "no fuel tank" and "burn rate not published" honesty rules have nowhere to live.
- **No tier-break experience.** `fuelLadder()` (`input-plan.ts:1196`) is not rendered; the board defers live quotes/discounts to a Manual tool (`market-desk.tsx:1054-1061`), so the prompt's first success - buying across a tier break and seeing $/L drop - is unavailable.
- **No delivery fee, stock-after, cap-remaining or prepaid line** in the order deal (`action-summary.ts:122-196`); Confirm can reveal a new number.
- **No delivery queue or duplicate merge.** "Arriving day X" (`action-summary.ts:133-142`) is not a queue with scheduled/in-transit/settled states or a link to an existing delivery.
- **No cash strip** tying cash, payables, operating-line interest and carrying cost with dates.
- **No shock cover or reversion view.** The shock list shows an expiry year/day (`market-desk.tsx:1162`) but not which inventory covers it or the trend back to normal.
- **No four-strategy comparison** and no persistent receipt.
- **Price basis is not reconciled.** The prompt requires the same pump/delivered/per-litre basis across gauge, dialog and work-order cost; today the board shows a catalog list price and defers everything else.
- **First-use terms missing.** Macro, tier, rationing and carrying cost have no glossary entries, though basis and cost-stack do (`glossary.ts:405`, `887`).

## Proposed UX

- **One Market desk with an Inputs tab** containing a quote board, a fuel board (yard gauge + machine list), an input catalog, an order dialog, a delivery queue, a shock banner and a cash strip; season comparison at year end. Reuse Card/Badge/MetricGauge/table and the generic action dialog; no new navigation.
- **Quote board:** one row per input with the current quote, its components already shown in the price split (`market-desk.tsx:1064-1129`), a trend arrow and a named basis (pump / delivered / per-litre in a work order). The same basis reconciles across gauge, dialog and work-order cost; provide a basis toggle. A quote's age is marked and refreshed before an order. Where the engine has not published a future quote, say "not published" rather than forecast.
- **Fuel board:** yard tank gauge showing litres, the 2,000 L capacity and incoming litres with a "fill to" control that stops at the safe maximum and explains why; a reserve floor appears only if the engine enforces one. Machine tank list shows name, litres, capacity, burn rate and hours to empty; a machine with no tank reads "no fuel tank", one without a burn rate reads "burn rate not published" (`action-summary.ts` uses "not published" for missing prices as a precedent).
- **Order dialog (reuse `action-dialog.tsx`):** whole-unit stepper bounded by cap and cash with a text field beside it; tier steps (500 L / 1,000 L) shown as selectable bands; above Confirm in "The deal" (`action-dialog.tsx:753-784`), unit price with components, discount, delivery fee, total, stock after, cap remaining, prepaid/cash and cash-after on one basis. A blocked order writes "room for 1,400 L, not 2,000", "cap remaining X", "60% rationed" or "duplicate delivery" on the control (`action-dialog.tsx:846-858`).
- **Delivery queue:** rows with ETA, quantity, partial-fill state and cash already posted; a duplicate order is visibly merged into the existing delivery, not doubled. Link from the board and the receipt.
- **Shock banner:** shock kind, price multiplier, rationing limit, remaining window and the inventory that covers it; a trend view shows reversion. No invented end date.
- **Cash strip:** cash, payables due, operating-line interest and carrying cost with dates.
- **Receipt:** after confirming, the dialog keeps input, quantity, unit price and tier, delivery fee, total, cash/prepaid line and delivery date until dismissed, with "view delivery" as the next step; a rationed order states the accepted percentage.
- **Season comparison:** bulk, just-in-time, shocked and overbought columns with input cost, work completed, cash and NAV, reusing the season recap component.
- **Primary flow:** read quote → fill yard → order bulk input → survive shock → read cash strip → compare. No auto-buy: the game may suggest a tier break, the player always confirms.

## Data and server needs

- A fuel/tank projection: yard capacity and incoming litres, reserve floor if enforced, machine capacities, burn rates and hours-to-empty. None are currently projected to the client.
- Tier steps and a delivered-price projection with fee, discount, stock-after and cap remaining; the board defers these to the Manual input-market tool (`market-desk.tsx:1054-1061`).
- A delivery-queue projection with ETA, fill state, cash posted and a duplicate key so merges are real, not cosmetic.
- A cash strip with payables, interest and carrying cost, plus a shock-cover dataset; shocks themselves are already projected (`protocol.ts:3263`, `market-desk.tsx:1131-1172`).
- A four-strategy season dataset with input cost, work completed, cash and NAV.
- Privacy: farm-state projections only (`redact.ts:25-45`).

## Accessibility

- Full keyboard path: map → Market desk → input row → order dialog → Confirm; focus trapped and restored (`action-dialog.tsx:264`).
- Price moves carry an arrow and a word, never colour alone; shock/cap states have icons; existing badges pair word with variant (`market-desk.tsx:1135-1164`).
- Units always: L, $/L, t, $/t, % with tabular figures (`market-desk.tsx:1017-1051` uses `tabular-nums`).
- The trend chart needs a text summary and a data-table toggle; the price split list already reads as text (`market-desk.tsx:1066-1123`).
- Reduced motion removes the ticker animation; the settled quote remains; sound opt-in.
- Explain macro, tier, rationing and carrying cost on first use; basis and cost-stack already have entries (`glossary.ts:405`, `887`).
- At 360 px the order dialog stacks quantity/tier/total without horizontal scroll, the fill slider keeps a text field beside it, Confirm is a 44 px sticky target, and axe is serious/critical clean; the yard gauge's accessible name reads "yard tank 1,400 of 2,000 L, 40 L arriving".

## Player mental model and learnability

- **Prerequisites:** prices move; inputs are used up by work; storage has limits.
- **Likely misconception:** buying cheap is always winning. Overbuying ties up cash, hits caps and can lose to a carrying cost; the season comparison must show it.
- **First success:** buy across a tier break and see the per-litre price drop on the receipt - currently blocked because the tier surface is a Manual read tool (`market-desk.tsx:1054-1061`).
- **Teaching order:** read quote → fill yard → order bulk input → survive shock → read cash strip → compare strategies.
- **Safe practice:** practice mode with a small tank and cap; every order previewed; no purchase irreversible once delivered, but preview is the safeguard.

## Usability risks

- **Pump price compared with a delivered price** - prevention: every price names its basis and the same basis reconciles across gauge/dialog/cost; recovery: basis toggle on the board.
- **A stale quote used to buy** - prevention: board marks quote age and refreshes before an order; recovery: dialog shows the current quote (`action-summary.ts:122-131` already shows "not published" when missing).
- **A partial fill read as a full order** - prevention: delivery row states "60% filled" and cash posted; recovery: reorder remainder at current price.
- **A shock assumed permanent** - prevention: banner shows remaining window (`market-desk.tsx:1162`) and inventory cover; recovery: trend view shows reversion.
- **A disabled Order with no visible reason** - prevention: cap/cash/duplicate reason written on the button with the blocking number (`action-dialog.tsx:846-858`); recovery: link to existing delivery or cap remaining.
- **Trust risk - missing burn rate read as no fuel use** - prevention: "burn rate not published", not 0 hours to empty; recovery: machine log lists last fill.

## Emotional experience and pacing

- **Before:** anticipation and a little greed - the market is a puzzle.
- **During:** focused arithmetic comparing tiers, caps and cash.
- **After:** satisfaction when a fill lands cheap; discipline when the right move was to wait.
- **Peak and ending:** a full shed bought below the season average; ending is the input comparison. Remove fear of missing out: a missed tier is a lesson, not a loss state.

## Juice and feedback moments

- **Order confirmed** (level 2): quantity rolls into the delivery queue and total settles on its final number; reduced motion: static rows; sound: soft ledger stamp, opt-in.
- **Delivery arrives** (level 2): tank gauge or stock row rises to delivered amount; reduced motion: final level; sound: quiet pump stop, opt-in.
- **Tier break reached** (level 1): tier row highlights with new unit price; reduced motion: static highlight; sound: none.
- **Shock passes** (level 3): banner closes and comparison records what inventory saved; reduced motion: final card; sound: low clearing tone, opt-in.
- Decision surfaces stay at level 1; no slot-machine feel on price ticks.

## Open questions

- Can a student feel a macro signal without an economics lesson, or does the trend arrow need a short story, given the split already shows beta/energy factors (`market-desk.tsx:1096-1118`)?
- Is carrying cost a good teacher, or does it make bulk buying feel pointless?
- Should the pump premium be a real trap or only a convenience?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every fuel price names its basis and the same basis reconciles across gauge/order/work-order cost.
- [ ] The yard gauge shows capacity, incoming litres and any enforced reserve floor together.
- [ ] An order shows tier discount, delivery fee, stock after and cap remaining.
- [ ] A partial fill or rationed order is labelled and its cash reconciled.
- [ ] A delivery posts once and the stock matches the order.
- [ ] A shock shows its window, multiplier and covering inventory.
- [ ] Any unpublished value shows an honest unavailable state.
- [ ] The order form uses a whole-unit stepper bounded by cap and cash, with input from the catalog picker.
- [ ] The order receipt stays in the dialog until dismissed.
- [ ] A missing burn rate shows "not published", never zero use.
- [ ] At 360 px the order dialog has no horizontal overflow, and axe is serious/critical clean.

## Core dependencies (out of scope)

- Macro price coupling, supplier tiers, shock generation, rationing and fuel discount tiers are engine models; the UI displays published outputs (`market-desk.tsx:1009-1172`).
- Tank capacity, reserve, stock caps, delivery scheduling and prepaid conversion are engine rules.
- Cash, payables, credit interest, carrying cost and NAV are engine authority.
- If the engine does not publish a future input quote or the remaining shock window, the UI shows an honest unavailable state rather than a UI forecast (`market-desk.tsx:1124-1128` is the precedent).
- Yard/machine tank, tier-step and cash-strip projections are not currently published; until they are, those surfaces say "not published" rather than estimating.
