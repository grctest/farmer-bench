# Price spike event - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/04-price-spike-event-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine already applies a seeded, capped price-spike multiplier to the market close and keeps the unshocked base beside it (`market-system.ts:466-517`), and the dashboard shows a `spike ×N` badge, the pre-spike close on the price board and an active-event list with days left (`market-desk.tsx:859-874`, `market-depth.tsx:1396-1444`), but there is no event card, stage ladder, duration band, affected-lot readout, spike line in the sale dialog or event history.

## What the prompt asks for

- Make a price spike a visible, time-bound opportunity instead of a hidden number change.
- Teach that spikes are temporary and revert, so selling into strength beats chasing the top.
- Give a clear window: what spiked, by how much, since when, and what remains of the usual duration.
- Keep the decision honest: the bumped close is real, but the next close may be lower.
- Attribute the outcome afterwards: "you sold 2 days into the spike at $5.14; the price is now $4.71".
- Let the event be noticed without flashing, sound-only cues or panic design.
- Surfaces: Event card in the Alerts tab, spike badge on the Price board, Market banner, sell dialog; manual active-events list, sale event line, event history; an AI decision card with the realized result in replay.
- Bounded quantities, a limit order during the window, a labelled Hold, and full keyboard and 360 px support.

## Current UX support

Legend: **yes** = the mode shows or can do it today; **partial** = reachable but generic, incomplete or buried; **no** = absent. Modes: Guided Farm (`/game` desks and wizards), Manual (`/play` tool index and forms), AI cockpit (`/ai` transcript and the RunDetail decision trace).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Spike visible on the board | partial | partial | partial | A `spike ×N` badge and pre-spike line per price row (`market-desk.tsx:859-874`); the cockpit sees it only through generic tool output. |
| Active event listed with remaining time | partial | partial | no | `MarketEventBoard` lists active events with severity and `Nd left` (`market-depth.tsx:1396-1444`); start day is never shown. |
| Stage ladder (watch → warning → active → resolved) | no | partial | no | `eventStage` exists in the engine (`events-breadth.ts:86-110`) and `get_events action=summary` returns it (`tools/registry/events.ts:60-72`); no desk renders it. |
| Magnitude chip | partial | partial | no | Header badge `price ×1.32` (`market-depth.tsx:1407-1411`); no percent chip and no per-commodity magnitude. |
| Pre-spike close beside the current close | partial | partial | no | Shown per row only while a spike is active (`market-desk.tsx:865-872`); the event board does not show it. |
| Affected lots with spike-adjusted value | no | no | no | No surface joins saleable lots to the event; `SaleableLots` shows the lot quote only (`market-depth.tsx:55-218`). |
| Typical duration band | no | no | no | The catalog duration is 4 ticks, one day (`events/events.json:32-38`); no band exists and the desk shows only days left. |
| Sell into the spike with a spike line | no | no | no | `estimateSale` has no spike row (`sale-estimate.ts:35-143`); the ticket groups generic adjustments by key pattern (`settlement-preview.ts:37-60`). |
| Limit order during the window | partial | partial | partial | `limit-order` fields exist (`action-fields.ts:399-401`); no event context or prefilled expiry. |
| Labelled Hold choice | no | no | no | No hold state exists on the event or the card. |
| Event history | no | no | no | `state.events` history is not projected to any desk; only active events reach the board (`observation.ts:3164-3167`). |
| Resolution line with player outcome | partial | partial | no | Start/end notices are appended (`market-system.ts:394-435`) and appear in Notices (`journal-panel.tsx:145-150`); they name a tick, not the player's outcome. |
| Combined note with a report day | no | no | no | Reports and events are separate systems with separate cards (`market-rhythm.ts:195-265`, `market-system.ts:466-531`); nothing joins them. |
| No flashing or strobing | yes | yes | yes | The event surfaces are static badges and lists; no animation is attached (`market-depth.tsx:1396-1444`). |
| Same seed, same event and bumped close | yes | yes | yes | Event scheduling and the market step are seeded (`market-system.ts:475-517`). |

## Gaps

- The spike is market-wide: one `spikeMultiplier` multiplies every crop's base price (`market-system.ts:505-517`), yet the badge is repeated on each price row (`market-desk.tsx:859-874`), implying each commodity spiked on its own. The honest wording is "a market-wide spike lifted every quote".
- Only active events are projected, and `startDay` is never filled even though `MarketEventView` allows it (`protocol.ts:3036-3045`, `observation.ts:3151-3188`); the player cannot see since when.
- No stage ladder, though `eventStage` is already computed for the events tool (`events-breadth.ts:86-110`, `tools/registry/events.ts:60-72`).
- No duration band: the real window is 4 ticks (`events/events.json:32-38`), so a "day 2 of typically 3-6" line would be fiction; the UI must show the real window instead.
- The pre-spike close lives only on the price board and disappears when the spike ends; the event board never pairs bumped and unshocked closes.
- No affected-lot list and no spike-adjusted value, so the opportunity is not attached to the player's grain.
- The sale dialog has no spike line and no reversion caution; `estimateSale` rows are quantity, base, grade, standing, moisture, dockage, haircut and net (`sale-estimate.ts:44-120`).
- No hold toggle, no event history, no post-event comparison, no "missed window" entry.
- The start/end notices are technical ("expires at tick 1234") and land in Notices, not Alerts (`market-system.ts:413,429`).
- No limit-order prefill from the event, no combined spike-plus-report note, and no "event on a commodity you do not hold" state.
- `spikeMultiplier` is a bare number in `MarketDeskView` (`protocol.ts:2769`) with no window, stage or affected products.

## Proposed UX

- **Event card** in the Alerts tab (not a new panel): headline `Corn price spike`, magnitude chip `+9%` derived from the multiplier, a stage ladder as a text list (`watch → warning → active → resolved`), `active since day 3 · ends day 4`, and the affected lots with their spike-adjusted value.
- **Honest scope line.** Because one multiplier hits every quote, the card says `A market-wide spike is lifting every quoted commodity` and lists the crops the player actually holds first.
- **Price board badge.** Keep it, but word it `market ×1.32` and always pair it with the unshocked close, which is already in `MarketPriceView.basePriceCents` (`protocol.ts:2924-2938`).
- **Sell dialog spike line.** `Base price $4.70 + spike $0.44 = $5.14/bu`, then fees and net, with a caution that carries a number: `The spike ends on day 4; if it ends first you would get about $X`. The split must come from the server, never be recomputed in the dialog.
- **Hold toggle.** A labelled choice with its consequence ("you keep the full reversion risk; the card stays marked holding"), never a silent default.
- **Limit order.** Prefilled with the bumped close, the distance in words (`above the spike close`), and expiry defaulted to the event's end.
- **Result line.** After resolution: `Spike ended day 4 at +6%; you sold on day 3 at $5.14` with the post-event close beside it, no scolding.
- **Event history.** Rows with date, commodity or market-wide, magnitude, duration, whether the player sold, and the difference from the post-event price.
- **Primary flow.** Badge → event card → compare pre-spike and current → sell part or set order or hold → preview with the caution → ticket with the spike line → resolution line → history.
- **Empty state.** `No market events today` with one sentence on how spikes arrive.

## Data and server needs

- Project event start day, stage and magnitude into `MarketEventView`; `startDay` is already optional in the protocol (`protocol.ts:3036-3045`) and `eventStage`/`marketEventReadout` already compute the rest (`events-breadth.ts:86-110`, `market-system.ts:347-387`).
- Project the real duration band from the event catalog (`events/events.json:32-38`) rather than a fictional multi-day typical band.
- Expose the spike/base split on the lot quote so the sale preview can itemize it; `SaleableLotView` carries base and net per unit (`protocol.ts:1060-1092`) but no spike-labelled line.
- Project affected lots and their adjusted values by joining saleable lots with the multiplier.
- Structured start/end notices with the final magnitude, the post-event close and the player's realized action, replacing the tick-number messages (`market-system.ts:413,429`).
- An event history slice from `state.events`, and a persisted hold marker if Hold is offered.
- A combined market note when a report day and a spike overlap.

## Accessibility

- No flashing, strobing or shake: the spike is a badge, a word and a number change.
- Reduced motion stops ticker movement and disables any duration-bar animation.
- Magnitude and direction are always text (`+9%`, `up`), never colour alone; the chip's accessible name says `up 9 percent`.
- Screen readers announce the event once when it becomes active and once when it resolves.
- The reversion caution is part of the normal reading order, not a hidden tooltip.
- Keyboard path: Alerts tab event card → chart → sell dialog → Review → receipt; Escape closes and focus returns to the event card; the stage ladder is a text list readable in order.
- At 360 px the event card, duration window and affected-lot list stack without horizontal overflow, sell steppers keep 44 px targets, and axe is clean for serious/critical.

## Player mental model and learnability

- **Prerequisites:** the student has a lot to sell and knows a price can move up and back down.
- **Likely misconception:** the spike is the new price. Every spike surface must show the pre-spike close and the end day so it reads as temporary.
- **First success:** sell part of a lot into a spike and see the spike line separated from the base price on the ticket.
- **Teaching order:** notice the badge, read the event card, sell part, watch the event resolve, then compare with the post-spike close in history.
- **Safe practice:** the first spike is read-only, and holding is always a labelled choice with the reversion risk attached.

## Usability risks

- **Chasing the spike top** - prevention: the card shows the real window and the caution carries a number; recovery: history shows the realized sale against the post-event close.
- **Confusing the spike with a permanent price change** - prevention: pre-spike and current close are always paired; recovery: the resolution line posts the final magnitude and the player's outcome.
- **Missing the window entirely** - prevention: a badge on the board and an Alerts entry; recovery: the history entry shows the missed delta and what a limit order would have done.
- **An unholdable lot disabled without a reason** - prevention: a lot already in transit or committed stays listed with the reason under it ("in transit to elevator, arrives day 4") and the hold option preselected; recovery: the dialog links to Orders for that lot.
- **Trust risk - a market-wide spike read as one crop's fault** - prevention: the card says every quote is lifted and ranks the player's holdings first; recovery: the resolution line names the post-event close per commodity.

## Emotional experience and pacing

- **Before:** a jolt of opportunity - the board jumped.
- **During:** quick, focused deliberation between selling and holding.
- **After:** satisfaction if sold into strength; a calm lesson if it reverted first.
- **Peak and ending:** the sale inside the window is the peak; the resolution line is the ending. Remove panic design - no flashing, strobing or countdown sirens.

## Juice and feedback moments

- **Spike activates** (level 2 in Guided Farm, level 1 in Manual and 0-1 in the cockpit): the badge appears beside the price with the magnitude and the stage ladder; reduced motion: static badge; sound: none.
- **Sell into the spike** (level 3 at a Guided Farm milestone, level 1 in Manual, 0-1 in the cockpit): the ticket reveals the spike line above the base price; reduced motion: all lines at once; sound: one bright coin, opt-in.
- **Event resolves** (level 1): the ladder marks resolved and the history row lands; reduced motion: same; sound: none.

## Open questions

- Do students sell into strength, or wait for more? A short heuristic walkthrough of the first event would answer it.
- Is a duration window more honest than a countdown to a single number?
- Should holding through a spike ever be rewarded, or does that teach the wrong lesson?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The spike's magnitude, age and remaining window are visible before selling.
- [ ] The settlement ticket separates the spike adjustment from the base price.
- [ ] The UI never claims a spike price is guaranteed to last.
- [ ] The event appears and resolves without relying on colour or motion.
- [ ] The same seed produces the same event and the same bumped close.
- [ ] No raw tool name, JSON or event id appears on the event card or sell dialog; the event reads by commodity and magnitude.
- [ ] The sell dialog shows the base price, the spike line, the net and the reversion caution together before commitment.
- [ ] Quantity and limit price are bounded and unit-labelled, and a lot that cannot be sold is disabled with its reason on the face.
- [ ] A sale during a spike ends in an in-dialog receipt that separates the spike from the base price and records the event stage.
- [ ] At 360 px the event card and dialog have no horizontal overflow and axe is clean for serious/critical.

## Core dependencies (out of scope)

- The seeded event roll that creates a spike and the magnitude ceiling that bounds it (`events-breadth.ts:33-77`).
- The market step that writes a persistent bumped evening close which later sales read (`market-system.ts:503-517`).
- Whether active events are exposed in the observation before a sale; the UI cannot show what the engine does not publish.
- The event lifecycle and duration model that the window describes (`events/events.json:32-38`).
