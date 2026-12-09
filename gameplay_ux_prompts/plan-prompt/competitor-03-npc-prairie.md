# Neighbour Prairie (NPC competitor) - gameplay UX prompt

> Adapted from `prompts/plan-prompt/competitor-03-npc-prairie.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

"The big farm next door takes the crew I wanted." The player feels real rivalry with a large, aggressive neighbour, but also learns to compete smartly: book earlier, use owned equipment or pick a different week instead of giving up.

## Goals

- Make Prairie's scale tangible: a large operation (about 1,120 acres in the arena band) that takes a big share of contractor capacity and elevator slots.
- Keep the pressure fair and bounded: the player must never be permanently locked out, and every refusal must show an enabling alternative.
- Show contention honestly with attributed capacity, not a vague "busy" message.
- Report relative NAV as unofficial context, separate from the official board.
- Preserve determinism: the same seed produces the same Prairie behaviour in a replay.

## Where it appears

- **Guided Farm:** a Neighbours card with Prairie as the large rival; a "Crews are tight this week" tip during peak weeks; a "Book earlier next time" lesson card after a refusal.
- **Manual:** Contractor Market capacity calendar; Elevator slot view; Market → Neighbours table; More Tools index for competitor view.
- **AI cockpit:** the competitor rows in observation, the model's booking response and the capacity outcome.

## Core loop

1. The player needs a contractor or elevator slot and opens the capacity view.
2. They see Prairie's booked share attributed beside other neighbours and remaining units.
3. They try to book; if capacity is gone, the refusal names Prairie's share and offers alternatives.
4. They choose an alternative week, outlet or owned machine.
5. They return to the Neighbours table to see how the season is going, with relative NAV clearly separate from their score.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| View capacity | Contractor Market or Elevator | Service/outlet, week | Stacked booked units by owner and remaining |
| Book a slot | Booking dialog | Field, acres, week, offer | Confirmed booking or specific refusal |
| Find alternative | Refusal → "Show options" | Service | Weeks/outlets with remaining capacity |
| View neighbours | Market → Neighbours | None | Prairie row with size band and relative NAV |
| Use owned equipment | Farm equipment panel | Machine, operator | Work order that bypasses hired capacity |

## Screens and panels

- **Prairie rival card:** name, description, size band, contractor share indicator ("large regional demand"), enterprises and relative NAV. It is informative, not a taunt.
- **Capacity heatmap:** weeks on one axis, booked share as a labelled cell with owner breakdown on hover or focus; remaining units always visible.
- **Refusal panel:** "No crew-days left in week 30. Prairie and other neighbours hold the remaining bookings." with buttons for the next available week, elevator alternative and owned equipment.
- **Relative NAV strip:** unofficial, labelled, no rank mixing.
- **Lesson card:** a short explainer on peak-week competition that can be dismissed and re-opened.

## Feedback and consequences

- **Before commitment:** booked share, remaining crew-days, the player's quote and the effect of a higher offer (access, not extra capacity).
- **After commitment:** confirmed week and locked cost, with the player's share shown in the calendar.
- **On refusal:** no cash or work order changes, and a named alternative is one click away.
- Reputation can expand the player's effective capacity; the UI shows the multiplier and explains that it does not create crew-days out of nothing.
- Relative NAV never appears on the result card or leaderboard.

## Progression and unlocks

- Appears with the first contractor booking. Early frustration at peak week becomes a lesson: book early or own equipment. Later seasons add reputation and alternative outlets as counters.
- Prairie remains a consistent rival so students can plan around it.

## Failure and recovery

- **Peak-week exhaustion:** specific message, next available week, alternatives.
- **Below quote:** explain the quote floor and show the minimum accepted offer.
- **Wrong phase or field:** explain the requirement and return the player to the form with the field preselected.
- **External labour disallowed:** point to owned equipment or the rule that opened the gate.
- **No arena:** neighbours are absent this run; capacity is still explained without fake attribution.
- **Stale capacity:** warn before confirming.

## Workers and automation

- Prairie competes for the same hired crews; the crew panel and contractor market share the capacity numbers. Owned machines and operators are the strategic counter.
- The AI cockpit shows the model weighing hired versus owned capacity with the competitor evidence visible.

## Accessibility and comfort

- The heatmap has a table alternative and keyboard focus for each week.
- Refusals are readable text with one primary next action, not just an error code.
- Size bands and shares are stated in words as well as numbers.
- Prices use units and tabular figures.
- Reduced motion removes heatmap transitions.

## Acceptance criteria

- [ ] A student can see Prairie's scale and its share of contention.
- [ ] Every capacity refusal offers at least one concrete alternative.
- [ ] The pressure is bounded: there is always a workable path in the season.
- [ ] Reputation's effect on capacity is shown and explained, without implying it creates crew-days.
- [ ] Relative NAV stays outside the official board.
- [ ] The same seed reproduces the same arena.
- [ ] An absent arena is shown honestly.

## Core dependencies (out of scope)

- Prairie's seeded behaviour, its contractor share and the shared-capacity math are core/runner-owned; the UI presents them.
- The exact acreage and opening economics come from the competitor catalog; the UI should show bands rather than private state.
