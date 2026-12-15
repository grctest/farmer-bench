# NPC-competitor benchmark farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/109-npc-competitor-benchmark-farmer.md`. Focus: the Guided Farm experience of running a season while scripted neighbour farms consume shared elevator slots and contractor capacity, and of comparing your farm with theirs.

## Player fantasy

You are racing the neighbours. The elevator line is shared, the contractor is booked by someone else, and the board shows where you stand against farms that are not you. You want the rivalry to feel fair and legible: see who took the slot, find another route, and beat their published NAV without ever confusing a friendly comparison with the official score.

## Goals

- **See the arena**: every scripted competitor with its published NAV, standing and booked units.
- **Understand contention**: your elevator queue and contractor hours shrink because NPC units hold them, and you can see by how much.
- **Route around it**: a documented alternative when a slot is taken - another outlet, another day, another contractor.
- **Keep the comparison honest**: relative rank sits beside your farm and stays out of the official board and fairness evidence.
- **Know who you are racing**: scripted actors with no access to your live farm state, not hidden players.
- **Repeat a season**: a fresh arena starts next year, with no competitor leaking into the official leaderboard.

## Where it appears

- **Guided Farm:** a Neighbour board on the farmstead map with competitor cards, a shared-capacity strip, a rank card labelled "relative, unofficial", and a route-around suggestion; contention chips on elevator and contractor forms; journal lines when a slot is taken.
- **Manual:** the market, contractor and finance tool groups - book a slot, hire a contractor, read the arena - with outlet and competitor pickers instead of free-text ids; brief here.
- **AI cockpit:** an arena view listing competitor bookings, the rank calculation and every rejected booking with its code; brief here.

## Core loop

1. **Notice** the arena: a competitor's booked units, a slot taken, or a rank change.
2. **Choose** a response: wait, book another outlet, shift the contractor week, or accept the delay.
3. **Confirm** the booking preview: slots left, who holds the rest, the wait and the cost.
4. **See** the booking or the queue, the arena tick and the updated relative rank.
5. **Plan** the next delivery around the shared calendar instead of against it.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the arena | Neighbour board | - | Competitors, published NAV, standing, booked units |
| Read your rank | Rank card | - | Relative position, labelled unofficial |
| Book an elevator slot | Market desk > Delivery | Outlet, day, load | Reserves a slot or queues with a wait |
| Hire a contractor | Contractor desk | Week, service | Books shared capacity or shows the next free week |
| Route around | Contention chip > Alternatives | - | Lists other outlets, days or contractors |
| Inspect a competitor | Competitor card | - | Published figures only - no hidden state |
| Compare NAV | Neighbour board > Compare | - | Your NAV beside each competitor's, same basis |

- **Booking controls:** outlet, day and load are pickers - the outlet from the serviced list, the day from the open calendar with free slots marked - and the load is bounded by stored bushels and truck capacity with a unit; a fully booked contractor week is disabled with "next free: W32" beside it.

## Screens and panels

- **Competitor cards:** name, published NAV, standing, booked elevator units and contractor hours, with a "scripted" label and no private data.
- **Shared-capacity strip:** elevator slots used and free per day, contractor hours booked and free per week, with your share highlighted.
- **Rank card:** "You are 4 of 6 this season - relative rank, not an official score", with the basis and the date.
- **Contention chip:** on any booking form, "2 of 4 slots held by NPC farms; next free: tomorrow 07:00".
- **Route-around drawer:** a short list of alternatives with cost and wait for each.
- **Compare view:** your NAV and each competitor's on the same basis, with the differences as text.
- **Empty state:** "No competitors this season. The arena starts when the season opens with shared elevator and contractor capacity."

## Feedback and consequences

- **Before commitment:** slots left, who holds them, the wait, the cost and the alternative routes.
- **After commitment:** the booking or queue position, the arena tick and the rank change.
- **Warnings:** last slot today, contractor fully booked, a competitor's delivery ahead of yours, rank moved.
- **Never hide:** that competitors are scripted, that rank is relative, or why a booking queued.
- **Always separate:** the friendly comparison from the official score - the rank card says so in words.

- **Deal before commitment:** the booking preview shows slots left, who holds the rest, the wait, the cost and the alternative routes before Confirm; a queued booking states "position 3 - runs tomorrow 07:00".
- **In-dialog receipt:** after booking the dialog keeps the slot or queue position, the arena tick and the rank change with its basis ("4 of 6 - relative, unofficial"), plus "Deliver another load".

## Progression and unlocks

- **New player:** one outlet and no competitors, so the delivery loop is learned alone.
- **First season:** the arena appears with two competitors and shared elevator slots.
- **Mid game:** contractor contention, more competitors and a rank worth watching.
- **Late game:** a season comparison that shows how the farm's choices moved against the arena.
- **Complexity grows by contention, not by rules:** the same board handles two or eight neighbours.

## Failure and recovery

- "All 4 elevator slots for today are booked, 2 by NPC farms. Next opening: tomorrow 07:00." -> route around or wait.
- "The contractor is fully booked this week. The next free week is W32." -> shift the job or use your own machine.
- "Your rank is 4 of 6 (relative). This does not affect your official score." -> the rank card repeats the basis.
- "A competitor booked the slot while you were confirming." -> the form refreshes with the new state.
- Every refusal stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Contractor capacity is shared: the crew panel shows your booked hours beside the arena's total.
- Your own machines are the fallback when a contractor is unavailable; the route-around drawer names the machine and the operator hours.
- Deliveries are work orders; the queue shows the slot you hold and the load assigned to it.

## Accessibility and comfort

- The arena table reads as a table: rows are competitors, columns are NAV, standing and booked units, with a text summary above.
- No color-only rank: position is a number and a sentence, not a red or green dot.
- Units everywhere: bushels, hours, dollars, with tabular figures.
- The shared strip has a text equivalent ("Elevator: 3 of 4 slots used; contractor: 22 of 30 hours").
- Reduced motion removes the rank count-up; the final number is immediate.
- 8th-grade copy; "relative rank", "arena" and "scripted competitor" are explained on first use.

- At 360 px the arena table becomes stacked competitor rows and the booking form is one column with no horizontal overflow; the rank card is a sentence, not a chart, and booking controls are 44 px targets.
- Axe reports no serious or critical violations with the Neighbour board and the booking dialog open; the shared strip has a text equivalent and the booking button's name matches its visible label.

## Player mental model and learnability

- **Prerequisites:** the student knows a queue is first come, first served, and that neighbours also use the elevator.
- **Likely misconception:** that competitors are other live players who can see your farm, or that relative rank is your score. The "scripted" label and the rank basis correct both.
- **First success:** booking around a taken slot and still delivering on time.
- **Teaching order:** delivery alone, then a competitor appears, then contention, then route-around, then the rank comparison.
- **Safe practice:** practice mode with a small arena; a queued booking can be cancelled before the slot runs.

## Usability risks

- **A taken slot reads as a bug** - prevention: the chip names the holder and the next opening; recovery: route-around is one click.
- **Relative rank is mistaken for the official score** - prevention: the card says "unofficial" and shows the basis; recovery: the compare view explains the difference.
- **Competitors are assumed to be live players** - prevention: a "scripted" label and no private data on their cards; recovery: the arena explainer.
- **Trust risk - published contention may not match what the booking gate enforces** - prevention: the chip shows the gate's own numbers; recovery: a queued booking states the reason it did not run.

- **The form offers a slot the booking gate then refuses** - prevention: the form reads the same totals as the gate and refreshes before Confirm; recovery: the refusal names the holder and the next opening and keeps the entered load.
- **A booked contractor week looks selectable with no reason shown** - prevention: booked weeks are disabled with "fully booked - next free W32"; recovery: the route-around drawer names your own machine and the operator hours.

## Emotional experience and pacing

- **Before:** curiosity about the neighbours.
- **During:** competitive attention as slots fill and the rank moves.
- **After:** satisfaction when a route-around works; humility when a competitor is ahead.
- **Peak and ending:** the peak is passing a competitor's NAV late in the season; the ending is the comparison view - keep it friendly, not humiliating. Remove any sense of unfairness by making every contention legible.

## Juice and feedback moments

- **Slot taken** (level 1): the booking form shows the contention chip with the holder and next opening; reduced motion: static chip; sound: none.
- **Rank moves** (level 2): the rank number steps and the compare bar shifts once; reduced motion: final numbers; sound: one soft tick, opt-in.
- **Season comparison** (level 3): each competitor's NAV settles beside yours, then your line; reduced motion: final table; sound: a quiet crowd murmur, opt-in.

## Open questions

- How much of a competitor's numbers should be public before comparison becomes copying?
- Should rank be shown from day one, or only after the first delivery?
- Is contractor contention a good lesson if the engine only publishes it without applying it?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Competitors are labelled scripted and expose no private farm state.
- [ ] Relative rank is labelled unofficial and is absent from the official board.
- [ ] A contended slot shows who holds it and a documented alternative.
- [ ] Arena state is deterministic under replay and resets for a new season.
- [ ] If contractor contention is published but not applied, the UI says so instead of implying a wait.

- [ ] No tool name, JSON or competitor id on the arena; competitors are named with a "scripted" label.
- [ ] Every number is bounded and unit-labelled: load within truck and stored bushels, slots, hours and dollars, with tabular figures.
- [ ] The deal is visible before commitment: slots left, holders, wait, cost and alternatives before booking.
- [ ] The booking ends in-dialog with the slot or queue position and the rank change labelled unofficial.
- [ ] 360 px has no horizontal overflow and axe is clean; a test names that the relative rank never enters the official board.

## Core dependencies (out of scope)

- Competitor definitions, opening economics and arena advancement are engine authority; the UI displays the published arena state.
- Elevator and contractor capacity are engine and catalog rules; the UI shows the same totals the booking gate uses.
- Relative NAV and the official score are separate scoring outputs; the UI never merges them.
- Whether NPC capacity contention actually binds is an engine behavior; the UI reports what the engine does and shows "advisory" where it does not.
