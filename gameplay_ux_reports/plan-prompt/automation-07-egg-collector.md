# Egg collector - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/automation-07-egg-collector.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the collector is a real asset (3,200,000¢ capital, 200,000¢ annual maintenance, 2 kW, 1.25 h saved, 0.5 h kept, 200-head layer gate, `overnight_work_continuation` rule) and its nightly effect creates a graded egg lot at the catalog egg price, while the Animals desk shows eggs ready, laying head and lay multiplier and the storage and market desks show the resulting lot; but there is no collector card with the bound flock by name or dozens collected, no morning egg card with a Sell action and a withdrawal chip, and the one egg surface prints the raw enabling tool name.

## What the prompt asks for

- The collector's output as a real egg lot: about 0.08 dozen per hen at the market egg price.
- The 200-hen flock gate made concrete.
- The daily loop taught: collect overnight, grade in the morning, sell when price and withdrawal allow.
- Upkeep: 2 kW, condition wear, 200,000¢ service.
- The withdrawal gate kept intact: eggs from a treated flock stay unsellable even when collected.
- A Poultry barn machine slot, an Automation card, a morning "Eggs collected" inbox card, and a sale suggestion.
- A collector card with condition + 10% marker, 2 kW, rule chip, bound flock, last run, dozens collected.
- A morning egg card: dozens, grade, price per dozen, withdrawal chip, Sell.
- A flock link to the layer screen.
- The buy preview "capital X¢ + 2 kW of Y kW supply - about 0.08 dozen per hen" and the sale preview "48 dozen x 2.10¢ = 100.80¢ - no withdrawal".
- The dozen price from the catalog/market, never a hardcoded guess; an unavailable price says so instead of 0.
- Sell disabled under withdrawal with the days remaining on the button.
- Warnings: scale, no flock, no power, worn, withdrawal, storage full.
- 200-head minimum and cap, labour saved/remaining in the crew panel, and resale updating cash and NAV once.
- Receipts for Buy, Service and Sell eggs, with the morning card keeping the sale receipt until dismissed.
- An empty state naming cost and hen requirement.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Collector card with condition + 10% marker, 2 kW, rule, bound flock, dozens | partial | partial | no | asset card `equipment-desk.tsx:2175-2272`; gauge `:2204-2215`; power badge `:2195-2197`; target raw id `:2219` |
| Bound flock by name and link to the flock screen | no | no | no | `Target: {asset.targetId}` prints an id `equipment-desk.tsx:2219`; no link to the Animals desk |
| Morning egg card with dozens, grade, price, withdrawal chip, Sell | no | no | no | no card; the journal shows the engine notice `journal-panel.tsx:660-715`; notice `automation-effects.ts:290-291` |
| Egg lot created and visible | partial | partial | no | engine lot `automation-effects.ts:260-285`; storage lots `storage-desk.tsx:819-885`; market lots `market-desk.tsx:882`, `:933` |
| 0.08 dozen per hen shown | no | no | no | engine constant `automation-effects.ts:60`; Animals desk says it is not published `animals-desk.tsx:929-930` |
| Catalog/market egg price per dozen shown with the lot | partial | partial | no | market price rows with unit `market-desk.tsx:856`, `:899-903`; lot value total only `storage-desk.tsx:819-885` |
| Withdrawal blocks the egg sale with days remaining | partial | partial | no | herd sale gate `herd-plan.ts:750-780`; withdrawal clocks `animals-desk.tsx:1818`, `:1974`; no egg-lot chip |
| Egg panel readout (ready eggs, laying head, multiplier) | partial | partial | no | `animals-desk.tsx:877-935`; raw `Collect with {enablingTool}` `:887-888` |
| 2 kW against supply | partial | partial | no | badge `equipment-desk.tsx:2195-2197`; `power-panel.tsx:182-247` |
| Condition wear and 200,000¢ service | partial | partial | no | `equipment-desk.tsx:2198-2215`, `:2241-2255`; prorated repair `automation-assets.ts:533-590` |
| Nightly collected / not collected log | partial | partial | partial | notice `automation-effects.ts:290-291`; log `automation-plan.ts:374-418`; day recap `day-recap-dialog.tsx:91-140` |
| No-op reported honestly (no layers, no eggs) | partial | partial | no | silent return `automation-effects.ts:198`, `:240`; raw reason `automation.ts:761-766` |
| 200-head gate and cap visible before buying | no | no | no | refusal data only `operations.ts:700-730`; cap header `equipment-desk.tsx:2136-2141` |
| Buy verb with preview and confirmation | no | partial | no | no catalog entry; tool index over `buy_automation` `operations.ts:674-735` |
| Sell eggs verb with buyer picker | partial | partial | no | generic `sell_product`/market sell `market-desk.tsx:673`; no egg-specific dialog |
| Manual egg collection fallback | partial | partial | no | `collect_eggs` chore `species-husbandry.ts:48`; catalog `action-catalog.ts:421` |
| Labour saved / still required in the crew panel | partial | partial | no | automation header `equipment-desk.tsx:2154-2159`; not in the People desk |
| Empty state with cost and hen requirement | no | no | no | generic `equipment-desk.tsx:2009-2012` |
| AI setup and egg lots generated | no | no | no | trace names tools only `decision-trace-panel.tsx:70-90,135` |

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

## Gaps

- There is no collector-specific card: the egg collector is one row in the generic asset grid (`equipment-desk.tsx:2163-2274`), with no bound flock name, no dozens collected, no eggs-per-hen line and no flock link. `linkedId` is printed as a bare id (`:2219`).
- There is no morning egg card. The collector's only trace is the notice "Automatic collector gathered N eggs" (`automation-effects.ts:290-291`) in the journal (`journal-panel.tsx:660-715`), with no grade, price, withdrawal state or Sell verb, and no sale suggestion.
- The egg lot's price is not shown as a per-dozen figure on the card: the engine values the lot at `EGG_CENTS_PER_DOZEN` (`automation-effects.ts:69-72`, `:245`) and the lot carries a total `valueCents` (`:260-285`), but the storage and market cards show the total, and the per-dozen quote lives in a separate market table (`market-desk.tsx:856`).
- The withdrawal gate is not beside the eggs. Herd withdrawal clocks and the livestock sale gate exist (`herd-plan.ts:750-780`, `animals-desk.tsx:1818`, `:1974`), but no egg-lot surface carries a withdrawal chip, and the Sell action has no days-remaining label.
- The Animals egg panel prints the raw tool: `Collect with {eggs.enablingTool}` (`animals-desk.tsx:887-888`) shows something like `collect_eggs` instead of "Collect eggs".
- The 0.08 dozen per hen figure is deliberately withheld (`animals-desk.tsx:929-930` says eggs per hen per day is not published) while the engine uses it (`automation-effects.ts:60`); if the buy preview is to promise it, the figure must be published and labelled an estimate.
- No-op nights are silent: with no layers or no eggs the effect returns nothing (`automation-effects.ts:198`, `:240`) while the execution reason stays `asset_executed:egg_collector` (`automation.ts:761-766`), printed in the day recap (`day-recap-dialog.tsx:127-130`).
- The 200-head gate, cap and 2 kW load appear only after a refusal (`operations.ts:700-730`).
- The collector does not check withdrawal at collection (the lot is created regardless, `automation-effects.ts:260-285`); that is correct only if the sale gate is unmissable, and today it is not on the egg surface.
- Labour split lives in the automation header (`equipment-desk.tsx:2154-2159`), not the crew panel.
- No empty state, tutorial beat or suggestion mentions the collector (`tutorial.ts`, `hints.ts`, `suggestions.ts`).

## Proposed UX

- **Collector card**: "Egg collector · flock L-1 (240 hens)", a condition gauge with the 10% marker, a `2 kW` chip, a rule chip "Overnight collection · bound", "Last night: 19.2 dozen collected" and a flock link.
- **Morning egg card** on the inbox/Guided home: dozens, grade, "2.10¢/dozen - market", withdrawal chip, and a Sell button that is either live or reads "Sell blocked - withdrawal, 6 days left" with "View withdrawal".
- **Sale dialog**: dozens x price with the buyer, the withdrawal state and days remaining, the storage lot, and a receipt kept on the morning card until dismissed.
- **Egg panel cleanup**: replace `Collect with collect_eggs` with "Collect eggs" and a verb; keep "Eggs per hen per day is not published" unless the figure is published.
- **Buy dialog**: capital, 2 kW against supply, live 200-hen check, cap, and "about 0.08 dozen per hen per night (estimate)" only if the number is published. Receipt: cash settled once and the rule prompt.
- **Empty state**: "No egg collector. Hens lay every day; a collector costs 3,200,000¢ and needs 200+ hens."
- **Warning stack**: scale, no flock, no power, worn, withdrawal, storage full - each with a verb.

## Data and server needs

- Publish the egg price per dozen and the dozen count on the collected lot, or a dedicated morning-egg slice, so the card does not re-derive the price.
- Publish a per-egg-lot withdrawal state with days remaining, joining the flock's withdrawal clocks (`animals-desk.tsx:1818`, `herd-plan.ts:402-445`).
- Publish the bound flock's display name and head count on the automation asset row (`linkedId` is a bare id, `equipment-desk.tsx:2219`).
- Publish the 0.08 dozen/head figure if the UI is to preview it, or keep the preview qualitative.
- Emit a structured egg-collection notice with dozens, grade and herd, and a no-op code when nothing was collected.
- Fix or publish the last-run join (`observe-views.ts:2748-2751` vs `automation.ts:743`).
- Add `buy_automation` and richer `set_automation` catalog actions, and expose the 200-head gate, cap and 2 kW as current state.
- Surface the automation labour split where the crew panel reads labour.
- Reconcile when egg revenue is booked: the collection posts `livestock_sales` (`automation-effects.ts:246-258`) while the lot is still in inventory.

## Accessibility

- Keyboard path: Office -> Equipment -> Automation -> collector card -> Sell eggs; the action dialog traps focus and restores it (`action-dialog.tsx:217-230`).
- Condition, withdrawal and power use text + icon, never colour alone (`equipment-desk.tsx:2198-2202`; `RiskBadge`).
- Dozens, prices and dates use tabular figures with units; the card mixes `money()` with bare kW and h/day today (`:2253`, `:2196`, `:2223`).
- The withdrawal days remaining must be in the Sell button's accessible name, not only in a tooltip.
- Reduced motion: no conveyor animation; counts update instantly.
- At 360 px the condition bar, power chip and flock link stack with no overflow; the card already wraps (`:2180`, `:2240`).
- Axe: a disabled Sell must announce its withdrawal reason; the morning card's grade chip needs a text label.

## Player mental model and learnability

- **Prerequisites:** hens lay eggs daily, eggs are gathered and graded, and eggs can be sold.
- **Likely misconception:** collected eggs are automatically sellable. A treatment withdrawal still blocks the sale, so the morning card must carry the withdrawal chip beside Sell.
- **First success:** collect overnight, find the morning lot with grade and price, and sell it.
- **Teaching order:** the morning gather -> grading and the market price -> the withdrawal gate -> scale (200+ hens) -> power and service.
- **Safe practice:** it appears at 200 hens or the first egg sale, and manual collection remains (`species-husbandry.ts:48`).

## Usability risks

- **Selling eggs under withdrawal** - prevention: the chip disables Sell with days remaining; recovery: "View withdrawal" opens the flock health card.
- **Assuming a fixed egg price** - prevention: the price shown is the market value and updates with it; recovery: the card states the price source.
- **Missing a stalled collector** - prevention: condition, power and rule state on the card; recovery: each failure names the next action.
- **An unbound flock** - prevention: the card shows the bound flock or "none"; recovery: "Bind flock" from the error.
- **A disabled Sell with no visible reason** - prevention: "Sell blocked - withdrawal, 6 days left" on the button; recovery: the chip opens the flock card.
- **A missing egg price read as zero** - prevention: "price not available" and Sell waits; recovery: the card names the source once it returns.
- **A collector that looks idle but is worn** - prevention: condition as a percentage with a text state and the 10% marker; recovery: Service is one click from the card.

## Emotional experience and pacing

- **Before:** hopeful - mornings could be easier.
- **During:** a pleasant routine as the tray fills and the price is read.
- **After:** a small daily win when the lot sells.
- **Peak and ending:** the first full morning egg card is the peak; the weekly egg revenue line is the ending. Remove grind - gathering stops being a chore.

## Juice and feedback moments

- **Morning collection** (level 2): the egg tray fills and the dozen count posts on the morning card; reduced motion: count update; sound: soft cluck, opt-in.
- **Egg sale** (level 1): the card posts dozens x price with the withdrawal chip cleared; reduced motion: final numbers; sound: none.
- **Collector stalled** (level 1): the card shows the reason with a fix button; reduced motion: same; sound: none.

## Open questions

- Is 0.08 dozen per hen intuitive, or should the UI show eggs per hen?
- Do students connect flock health to egg output before the first bad week?
- Should grading be automatic, or is it the interesting morning decision?
- Is egg revenue meant to be booked at collection or at sale?

## Acceptance criteria

- [ ] A student can buy, bind and sell collected eggs without reading JSON or a tool name.
- [ ] Purchase and service show a preview and a confirmation.
- [ ] Collected lots and sales appear in the journal and are inspectable.
- [ ] The egg price shown matches the catalog/market value, and an unavailable price says so instead of showing 0.
- [ ] Withdrawal blocks the egg sale with the days remaining.
- [ ] Power loss or a worn collector stops collection with a next action.
- [ ] The 200-head minimum and cap are visible before the buy attempt.
- [ ] Labour saved and remaining appear in the crew panel.
- [ ] Resale updates cash and NAV once.
- [ ] The collector card shows the bound flock by name, the 2 kW load, the rule state and the condition with a text state.
- [ ] The sale dialog shows dozens, the market price per dozen, the buyer and the withdrawal state, and blocks with the days remaining.
- [ ] Buy and Service preview the cash line and the effect before confirmation, and the receipt settles each once.
- [ ] At 360 px the card and dialogs do not overflow horizontally, and axe is clean with the sale dialog open.

## Core dependencies (out of scope)

- The 0.08 dozen/head yield, condition decay and power gating are engine rules.
- Egg grading and prices are catalog and engine truth.
- Flock production, health and withdrawal come from the livestock system.
- Power comes from the power system.
- When egg revenue is recognised is an engine accounting rule.
