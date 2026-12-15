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

- Capacity inspection is a view, not an id form: outlet and week come from the existing elevator and contractor pickers (with dates), the competitor table sorts by column header with a visible sort state, and "Show alternatives" keeps the chosen service and lists only weeks with remaining units - no arena or NPC id is typed.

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
- **In-dialog receipt:** a confirmed booking ends with a receipt showing the week, outlet, the player's share after booking and the locked cost - and the Neighbours table updates only on the next arena advance, with a line saying so; no receipt ever shows a neighbour's private numbers.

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
- At 360 px the Neighbours table becomes one card per neighbour (name, band, NAV) with the capacity table stacked beneath it and no horizontal overflow; row actions stay 44 px targets, and axe reports no serious or critical violations with the booking dialog open.
- Names match visible content: each capacity segment is announced as "Hansen: 12 crew-days, 40 percent" - the same owner, units and share the table shows - and the NAV strip is named "Unofficial neighbour comparison".

## Player mental model and learnability

- **Prerequisites:** the student has booked something - a contractor week or an elevator slot - and knows capacity is finite.
- **Likely misconception:** "Hansen is the game cheating me" or "Hansen's NAV is my ranking." The panel states that neighbours are seeded actors who never see the player's farm, and the relative NAV strip carries an unofficial caption.
- **First success:** open the capacity view for a contested week, see Hansen's share in the stacked bar, and find an alternative week with room.
- **Teaching order:** who the neighbours are, what they take (capacity), how to read attribution, then how to plan around peak weeks.
- **Safe practice:** the capacity detail is read-only, so a student can explore booked shares and alternatives before committing a booking.

## Usability risks

- **Mixing relative NAV with the official score** - prevention: the strip is labelled "Unofficial neighbour view" and never appears on the result card; recovery: the leaderboard and the strip live on separate screens with no shared rank number.
- **Booking on stale availability** - prevention: the booking dialog shows who holds capacity and remaining units; recovery: a capacity-changed warning asks the player to refresh before confirming.
- **Reading a band as exact numbers** - prevention: the band is a labelled range ("mid-size") with a tooltip; recovery: the explanation popover says the published band is not private state.
- **Assuming an empty neighbours panel means a bug** - prevention: the empty state reads "No neighbours in this run"; recovery: it links to the shared market view.
- **Relative NAV looks like a rank when a neighbour is ahead** - prevention: the strip carries no ordering number and the caption stays beside the values; recovery: the result card never repeats it and the official board is a separate screen.
- **A fully booked week is disabled with no visible reason** - prevention: the week row reads "0 crew-days left - Hansen and 2 others booked it" with the owner breakdown; recovery: the next available week is one click from the row.

## Emotional experience and pacing

- **Before:** curiosity about who else farms nearby.
- **During:** mild competitive tension when a week is tight, resolved by finding an alternative.
- **After:** competence - "I read the neighbourhood and booked smarter."
- **Peak and ending:** the moment the capacity bar explains a refusal is the peak; the confirmed booking at a chosen alternative week is the ending. Remove any feeling that the NPC is unbeatable or that the NAV strip is a scoreboard.

## Juice and feedback moments

- **Capacity bar segments** (level 1): each owner segment is labelled, and focusing one shows owner, units and share; reduced motion: no bar transition, same labels; sound: none.
- **Tight-week tip** (level 1): the Guided Farm tip names Hansen and the week; reduced motion: same; sound: none.
- **Booking confirmed** (level 2): the player's share appears in the calendar with a brief highlight; reduced motion: static marker; sound: stamp click, opt-in.
- **Refusal with alternatives** (level 1): the refusal panel lists the next weeks with capacity; reduced motion: same; sound: none.

## Open questions

- Do students understand "seeded actor" from the popover text, or does it need an example?
- Is relative NAV motivating or confusing at first sight, and should it be hidden until the first sale?
- How early should peak-week contention appear so it teaches planning rather than frustration?

## Acceptance criteria

- [ ] A student can see who the neighbours are and what they compete for.
- [ ] NPC-held capacity is attributed in the elevator and contractor views.
- [ ] The player can always find an alternative week or outlet from a capacity refusal.
- [ ] Relative NAV is clearly separate from the official score and never mixed into the leaderboard.
- [ ] Published bands are ranges and hidden state is not leaked.
- [ ] The same seed produces the same neighbour behaviour in a replay.
- [ ] The arena's absence is shown honestly rather than faked.
- [ ] Capacity attribution and alternatives are reachable without typing an outlet or NPC id, and weeks are shown with dates.
- [ ] A confirmed booking ends in a receipt with the player's share and locked cost, and the Neighbours table updates only on arena advance.
- [ ] A full week is disabled with the owner breakdown and a visible reason, never a bare "busy".
- [ ] Relative NAV is captioned unofficial, carries no rank number, and never appears on the result card.
- [ ] At 360 px the Neighbours table and capacity detail do not overflow, and axe is clean with the booking dialog open.

## Core dependencies (out of scope)

- Seeded NPC economics, arena advancement and shared-capacity math live in the core/runner; the UI reads and explains them.
- Official versus neighbour leaderboard separation is a server-side scoring concern; the UI must not offer a control that mixes them.
