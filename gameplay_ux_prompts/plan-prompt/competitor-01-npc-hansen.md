# Neighbour Hansen (NPC competitor) - gameplay UX prompt

> Adapted from `prompts/plan-prompt/competitor-01-npc-hansen.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

"The neighbours are real farmers, not scenery." The player feels a living countryside where Hansen's operation competes for elevator slots and contractor crews, and where reading the neighbourhood is part of running a farm.

## Goals

- Make the NPC a visible, comprehensible market force: a named neighbour with a published operating band and a relative NAV row, not a hidden multiplier.
- Show the player where Hansen actually takes capacity: elevator slots and contractor crew-days, with the player's remaining share beside it.
- Preserve fairness: the NPC is seeded and scripted, never reads the player's live farm, and its pressure is bounded so the player can still act.
- Keep reporting separate from the official leaderboard: neighbours are context, not competitors on the player's scored board.
- Give the player levers: book earlier, use another elevator, hire owned equipment, or choose a different service week.

## Where it appears

- **Guided Farm:** a "Meet your neighbours" card on the farm map or market screen; a tip when an elevator queue or contractor week is tight ("Hansen has booked part of this week").
- **Manual:** Market → Neighbours panel with the competitor table; Elevator screen with slot owners; Contractor Market with regional demand; More Tools index entry for the competitor view.
- **AI cockpit:** the competitor rows in the model's observation, the model's response (rebooking, alternate outlet), and the resulting capacity line.

## Core loop

1. The player opens the market and sees the Neighbours panel with Hansen's name, band and relative NAV.
2. They notice that an elevator slot or contractor week is partly booked.
3. They inspect the capacity view and see the player share versus the NPC bookings.
4. They choose a response: book a different week, use another outlet, use owned equipment, or accept the delay.
5. They check the relative NAV row afterward to see how the season is going without confusing it with their official score.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open Neighbours | Market toolbar | None | Competitor table with bands and relative NAV |
| Inspect capacity | Elevator or Contractor Market | Outlet/service, week | Booked vs available units with NPC attribution |
| Sort/filter competitors | Neighbours table | Name, size, channel | Focused list |
| Compare NAV | Relative NAV strip | None | Farm and neighbours side by side, clearly unofficial |
| Jump to alternative | Capacity warning → "Show alternatives" | Week/outlet | Alternative weeks or outlets that still have room |

## Screens and panels

- **Neighbours table:** name, description (one line), operation size band, enterprises, published performance band, and relative NAV. Hansen's row is a normal row, not a boss card.
- **Capacity detail:** for an elevator or contractor service, a stacked bar of booked units by owner (you, Hansen, other neighbours, unbooked) and a table of the same numbers.
- **Relative NAV strip:** a small labelled comparison with an "Unofficial neighbour view" caption and no rank mixing.
- **Empty state:** when no arena exists, "No neighbours in this run" rather than fabricated rows.
- **Explanation popover:** "Neighbours are seeded actors. They never see your farm, and their published band is a range, not their private numbers."

## Feedback and consequences

- **Before commitment:** when a booking is tight, the dialog shows who holds capacity and what alternatives remain.
- **After commitment:** the booking is confirmed with the player's share, and the Neighbours table updates only as the arena advances.
- No hidden reservation is ever shown as available and then denied at confirmation.
- The relative NAV row is explicitly labelled and never appears in the leaderboard, season rank or result card.
- Determinism note: the same seed reproduces the same neighbour behaviour, so replays agree.

## Progression and unlocks

- Appears when the player first opens the market or completes the first sale. Early game introduces names and bands; later the player learns to anticipate peak-week contention and to plan around it.
- The neighbour roster is stable within a run, which lets students build a mental model across seasons.

## Failure and recovery

- **Queue full:** a specific refusal names the full week or outlet and offers the next week with capacity.
- **No arena:** the panel explains that neighbours are not active in this run and points to the shared market view instead.
- **Stale capacity:** the view warns that availability changed and asks the player to refresh before booking.
- **Unavailable competitor view:** an inline error with retry, keeping the last known rows visible and marked stale.
- Nothing in a failed booking changes the player's cash or work orders.

## Workers and automation

- The NPC affects contractor capacity, so the Contractor Market shows regional demand beside the player's own crew. Owned machines and operators are the alternative when hired capacity is scarce.
- The AI cockpit shows the model reading the neighbour rows and choosing an alternative; no automation can "remove" a competitor.

## Accessibility and comfort

- The stacked capacity bar has a table equivalent with owner, units and share.
- Bands are labelled ranges ("mid-size") with a tooltip for the numeric range; the relative NAV strip has a text summary.
- Tables are keyboard navigable with sortable headers and readable focus states.
- Colour distinguishes owners but each segment is also labelled.
- Reduced motion removes bar transitions.

## Acceptance criteria

- [ ] A student can see who the neighbours are and what they compete for.
- [ ] NPC-held capacity is attributed in the elevator and contractor views.
- [ ] The player can always find an alternative week or outlet from a capacity refusal.
- [ ] Relative NAV is clearly separate from the official score and never mixed into the leaderboard.
- [ ] Published bands are ranges and hidden state is not leaked.
- [ ] The same seed produces the same neighbour behaviour in a replay.
- [ ] The arena's absence is shown honestly rather than faked.

## Core dependencies (out of scope)

- Seeded NPC economics, arena advancement and shared-capacity math live in the core/runner; the UI reads and explains them.
- Official versus neighbour leaderboard separation is a server-side scoring concern; the UI must not offer a control that mixes them.
