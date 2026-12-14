# Egg collector - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/automation-07-egg-collector.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - egg collection and sale already exist as generic `collect` and `sell` chores, and withdrawal clocks are shown on the herd page, but the collector itself is only a generic automation record, with no morning egg card, no flock link, no dozen price beside the lot and no withdrawal chip on the Sell action.

## What the prompt asks for

- The collector's output as a real egg lot: roughly 0.08 dozen per hen, valued at the market egg price.
- The flock-size gate made concrete: 200+ hens before it pays.
- The daily loop taught: collect overnight, grade in the morning, sell when price and withdrawal allow.
- Upkeep: 2 kW, condition wear, a 200,000¢ service.
- The withdrawal gate kept intact: eggs from a treated flock stay blocked from sale even if collected.
- A Poultry barn machine slot, an Automation card, a morning "Eggs collected" inbox card and a sale suggestion.
- Buy, bind, service, sell-eggs and sell-asset verbs with previews; the 200-head minimum and cap enforced.
- A collector card with condition bar and 10% marker, 2 kW chip, rule chip, bound flock, last run and dozens collected.
- A morning egg card with dozens, grade, market price per dozen, a withdrawal chip and a Sell action.
- Warnings: scale not met, no flock bound, no power, worn out, withdrawal active, storage full.
- Prices are real: the dozen price is the catalog/market value and follows it.
- Crew panel: 1.25 h/day saved, 0.5 h/day still required; manual collection stays available.
- AI cockpit visibility of the lots created and whether the model sold or held them.
- Keyboard path, text + icon state, tabular dozens/prices/dates, reduced motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Egg collection chore | yes | yes | no | `collect` action (`action-catalog.ts:245-249`, `manage_livestock`) |
| Egg sale chore | yes | yes | no | `sell` action (`action-catalog.ts:445-451`, `sell_product`) |
| Morning egg card | no | no | no | no egg-specific card in `animals-desk.tsx` or `holdings-card.tsx:119-138` |
| Egg lot with grade and price | partial | partial | no | generic inventory rows (`holdings-card.tsx:119-138`); market prices in `market-desk.tsx` |
| Withdrawal chip beside Sell | partial | partial | no | herd page clocks (`animals-desk.tsx:574,717`); sale block (`herd-plan.ts:629-645`); not on the sell dialog |
| Collector automation card | partial | partial | partial | `equipment-desk.tsx:1334-1396`; `automationPlan` (`automation-plan.ts:193-237`) |
| Bind flock / rule chip | partial | partial | partial | `set_automation` (`operations.ts:387-522`); read-only drawer (`equipment-desk.tsx:1405-1435`) |
| 2 kW chip and power card | partial | partial | no | `automation-plan.ts:220-222`; `power-panel.tsx:112-285` |
| Buy with preview | partial | partial | partial | `buy_automation` returns only `costCents` (`operations.ts:691-696`) |
| Service with fee confirm | partial | partial | partial | `service_automation` (`operations.ts:746-774`) |
| Sell asset and NAV update | partial | partial | partial | `sell_automation` (`operations.ts:721-741`) |
| Nightly collection log | no | no | no | `lastAutomationNight` (`automation.ts:57-61,814`) only via `get_power_status` (`operations.ts:929-930`) |
| Flock link | partial | partial | no | herd selection exists on the map (`farm-board.tsx:238-288`), but not from the collector |
| Crew labour saved/required | no | no | no | `workforce-panel.tsx`; `crew-plan.ts:573-585` |
| AI lot/sale decisions | no | no | no | `RunDetail.tsx:607-620` lists tool names only |

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

## Gaps

- There is no morning egg card. The collected lot is one row among all inventory (`holdings-card.tsx:119-138`), with `productId` and a value but no grade, no price per dozen and no Sell entry point.
- The withdrawal state lives on the herd page (`animals-desk.tsx:574,717`) and in the herd tile (`view-model.ts:195-201`), never beside the egg lot or the Sell action; a player can attempt a sale and only learn from the error.
- The collector has no flock link: `equipment-desk.tsx` automation rows show id, kind, status, rule, kW and upkeep only (`equipment-desk.tsx:1356-1390`).
- `automationPlan` has no egg vocabulary: no dozens collected, no last run, no bound flock (`automation-plan.ts:193-237`).
- Egg price is engine/catalog truth (`automation-effects.ts:69-72`) and market prices are in `context.marketPrices` (`protocol.ts:1209`), but no component joins the egg lot to its price.
- No nightly collection line exists; the executions are stored (`automation.ts:57-61,814`) and only returned by `get_power_status` (`operations.ts:929-930`).
- `WorkforcePanel` has no automation labour line (`workforce-panel.tsx`).
- The 200-head gate and 20-asset cap are engine-side (`automation-profiles.ts:136-147`, `automation-assets.ts:172-177`) with no UI message.

## Proposed UX

- **Morning egg card (Home, above the chores):** a single card when a collector ran: "42 eggs collected overnight · 3.5 dozen · Grade A · 320¢/dz · value 1,120¢", a withdrawal chip (`Withdrawal - 4 days left, sale blocked`) with `View withdrawal`, and a `Sell eggs` primary action that opens the sale preview.
- **Collector card (Office > Equipment > Automation):** condition bar with a 10% marker, `2 kW` chip, rule chip (`Overnight continuation` bound / `No rule - idle`), bound flock link, "Last run: day N - 42 eggs", and "1.25 h/day saved · 0.5 h/day still needed".
- **Flock link:** the bound flock id is a button that selects the herd on the map and opens its Animals page.
- **Sale suggestion:** when the price is above the recent average and no withdrawal is active, a suggestion chip "Eggs at 340¢/dz - above the 30-day average; sell 3.5 dz".
- **Purchase dialog:** capital, annual upkeep, 2 kW, hens vs the 200-hen minimum, cap `n/20`, and "Collects eggs overnight; grading and selling remain yours (0.5 h/day)."
- **Warnings with persistence:** `Scale not met - 150 of 200 hens`, `No flock bound`, `No power - collection did not run`, `Worn out - service`, `Withdrawal active - sale blocked`, `Storage full - eggs at risk`.
- **Primary flow:** collector bought and bound -> morning card -> withdrawal check -> sell (price shown) -> cash and journal line -> service at 10% -> a stalled night explains itself.

## Data and server needs

- Add an `automation` block to `TurnContext` with the collector asset's condition, `serviceDue`, `serviceCostCents`, `powerKw`, bound flock, last run and the nightly collected quantity.
- Expose the egg lot's grade, quantity in eggs and dozens, valuation and origin herd, plus the current market price per dozen (`marketPrices` already exists at `protocol.ts:1209`).
- Expose the withdrawal state for each egg-producing flock (`blocked`, `daysRemaining`, product) in the herd projection so the chip and the Sell disable share one source.
- Project `lastAutomationNight` executions and effect notes (`AUTOMATION_EGGS_COLLECTED`) into the inbox as structured entries.
- Return purchase preview details from `buy_automation`: capital, maintenance, kW, scale gate and current scale, hours saved/required, expected eggs per hen.
- Surface the storage capacity for egg lots so `Storage full` is a real warning.

## Accessibility

- Keyboard path: morning card -> `Sell eggs` -> sale dialog -> confirm; dialogs trap focus (`action-dialog.tsx:64`).
- Withdrawal and power use text + icon; the chip reads "Sale blocked" in words, not only red.
- Dozens, prices and dates use tabular figures with units (dz, ¢); the per-dozen price is always followed by the dozen count so the multiplication is visible.
- Reduced motion disables the conveyor animation and the tray fill, keeping the count update.
- The morning card is a single labelled region with all values in its accessible name.

## Player mental model and learnability

- **Prerequisites:** the student knows hens lay eggs daily, eggs are gathered and graded, and eggs can be sold.
- **Likely misconception:** collected eggs are automatically sellable. A treatment withdrawal still blocks the sale, so the morning egg card must carry the withdrawal chip right next to Sell.
- **First success:** collect overnight, find the morning egg lot with grade and price, and sell it.
- **Teaching order:** the morning gather -> grading and the market price -> the withdrawal gate -> scale (200+ hens) -> power and service.
- **Safe practice:** it appears when the flock passes 200 hens or the player first sells eggs, and manual collection remains.

## Usability risks

- **Selling eggs under withdrawal** - prevention: the withdrawal chip disables Sell and shows days remaining; recovery: `View withdrawal` links to the flock health card.
- **Assuming a fixed egg price (trust risk)** - prevention: the price shown is the market value with its timestamp and source; recovery: the lot card states where the price came from.
- **Missing a stalled collector** - prevention: condition, power and rule state sit on the collector card; recovery: each failure names its next action.
- **Unbound flock** - prevention: the card shows the bound flock or `None`; recovery: `Bind flock` from the error.

## Emotional experience and pacing

- **Before:** hopeful - mornings could be easier.
- **During:** a pleasant routine as the tray fills and the price is read.
- **After:** a small daily win when the lot sells.
- **Peak and ending:** the first full morning egg card is the peak; the weekly egg revenue line is the ending. Remove grind - gathering should stop being a chore.

## Juice and feedback moments

- **Morning collection** (level 2): the egg tray fills and the dozen count posts on the morning card; reduced motion: count update; sound: soft cluck, opt-in.
- **Egg sale** (level 1): the lot card posts dozens times price with the withdrawal chip cleared; reduced motion: final numbers; sound: none.
- **Collector stalled** (level 1): the card shows the reason with a fix button; reduced motion: same; sound: none.

## Open questions

- Is 0.08 dozen per hen intuitive, or should the UI show eggs per hen?
- Do students connect flock health to egg output before the first bad week?
- Should grading be automatic, or is it the interesting morning decision?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can buy, bind and sell collected eggs without opening More tools.
- [ ] The egg price shown matches the catalog/market value.
- [ ] Withdrawal blocks egg sale with the days remaining shown beside the action.
- [ ] Power loss or a worn collector stops collection with a next action.
- [ ] The 200-head minimum and cap are enforced with clear messages.
- [ ] Labour saved and remaining appear in the crew panel.
- [ ] Resale updates cash and NAV once.

## Core dependencies (out of scope)

- The 0.08 dozen/head yield, condition decay and power gating are engine rules (`automation-effects.ts:59-60,188-295`).
- Egg grading and prices are catalog/engine truth (`automation-effects.ts:69-72`).
- Flock production, health and withdrawal come from the livestock system (`poultry.ts`, `herd-plan.ts:629-645`).
- Power comes from the power system.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-09-automation-infrastructure-energy.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: power & backup card, automation asset cards, nightly log, infrastructure watch, energy site card, rule-bound state.
- **Still open** (this report's own Gaps):
  - There is no morning egg card. The collected lot is one row among all inventory (`holdings-card.tsx:119-138`), with `productId` and a value but no grade, no price per dozen and no Sell entry point. - still open
  - The withdrawal state lives on the herd page (`animals-desk.tsx:574,717`) and in the herd tile (`view-model.ts:195-201`), never beside the egg lot or the Sell action; a player can attempt a sale and only learn from the error. - still open
  - The collector has no flock link: `equipment-desk.tsx` automation rows show id, kind, status, rule, kW and upkeep only (`equipment-desk.tsx:1356-1390`). - still open
  - `automationPlan` has no egg vocabulary: no dozens collected, no last run, no bound flock (`automation-plan.ts:193-237`). - still open
  - Egg price is engine/catalog truth (`automation-effects.ts:69-72`) and market prices are in `context.marketPrices` (`protocol.ts:1209`), but no component joins the egg lot to its price. - still open
  - No nightly collection line exists; the executions are stored (`automation.ts:57-61,814`) and only returned by `get_power_status` (`operations.ts:929-930`). - still open
  - `WorkforcePanel` has no automation labour line (`workforce-panel.tsx`). - still open
  - The 200-head gate and 20-asset cap are engine-side (`automation-profiles.ts:136-147`, `automation-assets.ts:172-177`) with no UI message. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
