# Price spike event - gameplay UX prompt

> Adapted from `prompts/sales-prompts/04-price-spike-event-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The student feels the rush of a market moment: the board jumps, the phone starts ringing, and the farmer has a short window to decide whether to sell into the spike or bet it runs higher.

## Goals

- Make a price spike a visible, time-bound opportunity instead of a hidden number change.
- Teach that spikes are temporary and revert, so "sell into strength" beats chasing the top.
- Give the player a clear window: what spiked, by how much, since when, and what remains of the usual duration.
- Keep the decision honest: the bumped close is real, but the next close may be lower.
- Attribute the result afterwards: "you sold 2 days into the spike at $5.14; the price is now $4.71".
- Let the event be noticed without flashing, sound-only cues or panic design.

## Where it appears

- **Guided Farm:** an Event card in the journal Alerts tab, a spike badge on the Price board, the Market desk banner and the sell dialog.
- **Manual:** the market observation's active-events list, the sell form's event line and Records → Markets → Event history.
- **AI cockpit:** a decision card showing the model noticing the event, reading the bumped close, choosing a sale, and the realized result in replay.

## Core loop

1. **Notice.** "Price spike: corn +9% · active" appears on the board and in Alerts.
2. **Check.** The player opens the event card: affected commodity, current bumped close, pre-spike close, days active, typical duration band and the lots it touches.
3. **Choose.** Sell all, sell part, set a limit order, or hold and accept the reversion risk.
4. **Confirm.** The sell dialog previews the spike-adjusted net with a plain warning: "This price may not last."
5. **See.** The settlement ticket shows the spike adjustment as its own line, and the event card records the player's action.
6. **Do next.** The player watches the event resolve and compares the sale with the post-spike price.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the event | Alerts → Event card | none | Commodity, magnitude, window, affected lots |
| Sell into the spike | Event card → Sell | lot, quantity | Preview with a spike line, then a ticket |
| Set a limit order | Event card → Order | lot, target, expiry | Working order during the window |
| Hold | Event card → Hold | none | Card marks "holding"; reversion risk stays visible |
| Compare with pre-spike | Event card → Chart | none | Pre-spike close, current close, band |
| Read event history | Records → Markets → Events | filter | Past spikes, magnitudes, durations, outcomes |

## Screens and panels

- **Event card.** A headline, a magnitude chip ("+9%"), a stage ladder (watch → warning → active → resolved), a duration bar with "day 2 of typically 3–6", and the affected lots with their spike-adjusted value.
- **Price board spike badge.** A small tag next to the commodity price; the number itself is always the authoritative close.
- **Sell dialog spike line.** "Base price $4.70 + spike $0.44 = $5.14/bu" followed by fees and net; a caution line about reversion.
- **Event history.** Rows with date, commodity, magnitude, duration, whether the player sold, and the difference from the post-event price.
- **Empty state.** "No market events today" with a short explainer on how spikes arrive.

## Feedback and consequences

- Before the sale: the spike-adjusted net, the pre-spike net, and "if the spike ends before you sell, you would get about $X".
- The warning is a sentence with a number, not a scary icon: "Spikes usually last 3–6 days; you are on day 5."
- After the sale: the ticket separates the spike from the base price, so the player sees exactly what the event paid.
- If the player sells after the spike, the journal says "The spike ended on day 5; you sold on day 7 at the reverted close" with no scolding.
- The event resolution posts an Inbox line with the final magnitude and the player's outcome.

## Progression and unlocks

- First spike: a guided read-only tutorial, then a simple "sell part" choice.
- After the first spike: limit orders during events.
- After two spikes: the history comparison and a "spike strategy" note.
- Later: multi-commodity events and the option to hedge instead of selling (if options are unlocked).

## Failure and recovery

- **Missed the window:** the history entry shows the missed delta and what a limit order would have done.
- **Sold just before a bigger spike:** the history shows the actual realized price, not a hypothetical top.
- **Order did not fill:** the order stays working with "spike ended" or "price not reached" and a cancel action.
- **Event on a commodity the player does not have:** the card says so and offers to set an alert for next time.
- **Conflicting event and report day:** both cards appear, with a combined note that the closes may be volatile.

## Workers and automation

- A "spike alert" automation can notify or place a pre-approved partial sale, with a rule summary and a one-time confirmation.
- Hauling a spike sale competes for trucks; the plan queue shows the wait and the spike countdown together.
- A broker or analyst duty can surface a second opinion during the event.

## Accessibility and comfort

- No flashing, strobing or shake; the spike is a badge, a word and a number change.
- Reduced motion turns the price ticker into a static list and disables the duration-bar animation.
- Magnitude and direction are always text ("+9%", "up"), not color alone.
- Screen readers announce the event once when it becomes active and once when it resolves.
- The sell dialog's warning is part of the normal reading order, not a hidden tooltip.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The spike's magnitude, age and remaining typical duration are visible before selling.
- [ ] The settlement ticket separates the spike adjustment from the base price.
- [ ] The UI never claims a spike price is guaranteed to last.
- [ ] The event appears and resolves without relying on color or motion.
- [ ] The same seed produces the same event and the same bumped close.

## Core dependencies (out of scope)

- The seeded event roll that creates a spike and the magnitude ceiling that bounds it.
- The market step that writes a persistent bumped evening close which later sales read.
- Whether active events are exposed in the observation before a sale; the UI cannot show what the engine does not publish.
- The event lifecycle and duration model that the countdown describes.
