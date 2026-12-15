# Opportunity-rotation farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/observability/04-opportunity-rotation-farmer.md`. Focus: the Opportunity Board experience of a feed that rotates to newly active domains across a pivot season, and a displayed count that matches what the engine really shows.

## Player fantasy

You are the farmer reading the market board at the start of a pivot season. A new domain just came alive - a lease opened, a processor started buying - and you expect the board to notice: new opportunities for the new domain, not the same four rows you have stared at since spring. You want the board to feel like a living radar of what the farm can do now, with an honest count and a clear reason each card is there.

## Goals

- **Rotate with the farm**: newly active domains produce new opportunity cards as the pivot season progresses.
- **No frozen slice**: the visible list is not a fixed leading slice that never changes while the candidate set grows behind it.
- **Reconcile the count**: the number on the board matches the number the engine actually shows - no doc-vs-source mismatch left for the player to discover.
- **Act from the card**: every opportunity names the tool that can pursue it and settles when the player acts.
- **Refresh after action**: the feed updates after an opportunity is taken, so stale cards do not linger.
- **Explain the order**: the player can see why a card ranks where it does.

## Where it appears

- **Guided Farm:** the Opportunity Board card on the farm desk, the domain filter chips, the opportunity detail sheet, the "new this season" marker, and the day-recap line for opportunities gained or expired.
- **Guided Farm:** an empty or quiet board that says which domain would need to activate to bring new work.
- **Manual:** the opportunity form with a domain picker, a sort picker (value, effort, distance) and a "show all candidates" toggle for expert inspection.
- **AI cockpit:** the job view lists the candidate set size, the visible slice size, the ordering key, and which active domains produced zero visible opportunities.

## Core loop

1. **Notice** the board: cards grouped by domain, with a "new" dot on freshly active ones.
2. **Compare** two cards: expected value, effort, distance and the tool each one needs.
3. **Open** a card to see why it exists - the domain, the trigger, the deadline if any.
4. **Choose** one and confirm the action after the usual preview.
5. **See** the result: the card settles, the feed refreshes, and the journal records the outcome.
6. **Plan** the next opportunity or wait for the next domain to activate.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open board | Farm desk | - | Domain-grouped opportunity cards with a reconciled count |
| Filter by domain | Board chips | Domain | Shows only that domain's cards, including newly active ones |
| Sort | Board toolbar | Value, effort, distance | Reorders the visible list and states the active order |
| Open opportunity | Card | - | Detail: trigger, expected value, effort, tool, expiry |
| Pursue | Detail sheet | Tool | Starts the matching action with the entity preselected |
| Show all candidates | Board footer | - | Reveals the full candidate count beside the visible slice |

- Domain and sort are selects (a known set), the sort control states the active order in words, and "show all candidates" is a labelled checkbox - no opportunity is identified by a typed id, and pursuing one opens its tool with the entity preselected.
- Expected value carries the currency unit and an estimate label, effort and distance carry their units, and the domain filter defaults to "all active domains" rather than an arbitrary first one.

## Screens and panels

- **Board header:** "8 opportunities from 4 active domains" - the count is the engine's, never a hard-coded doc number.
- **Domain group:** a header per active domain with its card count and a "new since day 140" tag when it just activated.
- **Opportunity card:** title, expected value with units, effort, distance, expiry and a tool chip.
- **Detail sheet:** the trigger ("you have pasture and a buyer"), the calculation in plain words, and what would make it disappear.
- **Quiet state:** "No opportunities in [domain] yet. It became active on day 140; offers usually follow within a week." with a link to the domain.
- **Reconciliation footer:** visible cards, hidden candidates and the sorting rule, all on one line.

## Feedback and consequences

- **Before commitment:** the detail sheet previews cost, time, expected return and risk; estimates are labelled and distinct from settled values.
- **After commitment:** the card resolves to taken or expired, the board count drops, and a journal line records the settlement.
- **Rotation:** when a domain activates, its group appears with a "new" marker and a short explanation of what changed.
- **Count mismatch:** if the board's number disagrees with the engine's candidate count, the footer says so instead of picking one.
- **Never hide:** an active domain with zero visible cards, a fixed slice, an expired card, or an estimate presented as a guarantee.
- **Trust:** every value on a card can be expanded to its inputs, and the board never shows a count it cannot reconcile.

- **In-dialog receipt:** pursuing an opportunity ends on a receipt - tool run, outcome, value realised vs expected (both labelled), and the board's refreshed count - with the card stamped "taken" in place rather than removed without a trace.
- **The deal is visible before commitment:** the detail sheet's review shows cost, time, expected return as an estimate, risk, and what the action would make disappear, before the player commits.

## Progression and unlocks

- **New player:** one active domain and two opportunity cards, sorted by value.
- **First pivot:** a second domain activates and the board visibly rotates; the "new" marker is taught here.
- **Mid season:** sorting, filtering and the full-candidate view unlock.
- **Later:** the player can compare seasons and see which domains reliably open which opportunities.

## Failure and recovery

- "This opportunity expired while you were deciding." -> the card greys out with the expiry day and the nearest still-open alternative.
- "This domain is active but shows nothing." -> the group stays visible with the reason and a "check again next phase" action.
- "The board count does not match the candidate list." -> the footer shows both numbers and a report action; the player is never told which to believe.
- "The action for this card is unavailable." -> the card names the missing prerequisite and the unlock that provides it.
- Every failed pursuit stays on the board with its reason; nothing disappears to hide the failure.

## Workers and automation

A pursued opportunity can be queued for the crew like any work order; the card then shows the assigned worker, the hours and the expected completion day. Automation suggestions are labelled and ranked separately from the player's own cards, so a busy board never hides the player's choices.

## Accessibility and comfort

- The board is a keyboard grid: arrows move between cards, Enter opens, Escape returns to the board.
- Domain groups and "new" markers use icon plus text; the new marker is not a color-only dot.
- Money values use tabular figures and the farm's currency unit.
- Reduced motion removes card entry animation; new cards simply appear at the top of their group.
- Plain language replaces market jargon; "candidate set" is "everything this domain could offer".

- Keyboard path: the board is a grid with arrows between cards, Enter opens the detail, Escape returns to the board with focus on the card, and the sort and filter selects are reachable before the grid.
- 360 px: cards form a single column with no horizontal overflow; cards and chips meet 44 px; axe is clean for serious/critical issues with the detail sheet open; a card's accessible name includes its visible title, value and tool chip ("Irrigation service - $1,200 estimated - field crew").

- Colour never carries the "new" state alone: the tag is a word plus an icon, and an expired card is greyed with the word "expired" and its day.

## Player mental model and learnability

- **Prerequisites:** the student knows domains can activate during a season and that opportunities are things to pursue.
- **Likely misconception:** "The board shows all the chances I have." The footer and the domain groups teach that the board is a slice of a larger candidate set, and sorting changes which slice you see.
- **First success:** taking a card from a domain that only activated this week.
- **Teaching order:** card -> domain group -> new marker -> count reconciliation -> sort/filter -> full candidates.
- **Safe practice:** practice mode; opening, sorting and filtering never commit the farm.

## Usability risks

- **The board is frozen on the earliest domains** - prevention: a "new since" marker and a domain group that appears the phase a domain activates; recovery: the full-candidate view shows the hidden cards.
- **The displayed count is a stale doc number** - prevention: the count is read from the engine and reconciled in the footer; recovery: the mismatch line with both numbers.
- **A card promises value it cannot deliver** - prevention: expected values are labelled estimates with their inputs; recovery: expand the calculation before committing.
- **Trust risk: an expired card still looks takeable** - prevention: expiry is shown on every card and enforced in the action; recovery: the nearest open alternative is offered.

- **A card's expected value reads as a promise** - prevention: the estimate tag, the units and the expandable inputs sit on the card; recovery: the detail sheet shows the range and what would change it.
- **The "show all candidates" toggle hides the true total when off** - prevention: the footer always states visible and hidden counts with the sorting rule; recovery: one click reveals the full list without losing the current sort.

## Emotional experience and pacing

- **Before:** curiosity at the start of a pivot season - what can this farm do now?
- **During:** comparison and the pleasant tension of choosing between good cards.
- **After:** momentum when a new domain pays off; patience when it does not yet.
- **Peak and ending:** the peak is the first card from a newly active domain; the ending is the season line that shows which domains carried the farm. Remove the feeling that the board is repeating itself.

## Juice and feedback moments

- **New domain activates** (level 2): its group slides in with a "new" tag and a single soft pulse; reduced motion: static tag; sound: none by default.
- **Opportunity taken** (level 2): the card stamps "taken" and the count ticks down to the engine value; reduced motion: instant stamp; sound: soft tick, opt-in.
- **Season pivot recap** (level 3): the day recap shows domains that turned active and the opportunities they brought; reduced motion: static recap; sound: quiet chime, opt-in.

## Open questions

- Should the board show every candidate, or keep a ranked slice with a clear "more" affordance?
- How quickly after a domain activates should its first opportunity appear for the rotation to feel alive?
- Do students understand "active domain", or does it need a friendlier name like "new part of the farm"?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A newly active domain can produce a visible opportunity in the same seeded run.
- [ ] The board's displayed count matches the engine's candidate count, and any mismatch is shown rather than hidden.
- [ ] The visible list is not a fixed leading slice: sorting and filtering can surface cards from every active domain.
- [ ] Every opportunity names its enabling tool and its expiry.
- [ ] Taking an opportunity refreshes the board so the card no longer appears open.
- [ ] Pursuing a card ends in an in-dialog receipt with the outcome and the refreshed count; the detail sheet shows the full deal before commitment.
- [ ] Every value is unit-labelled and estimate-marked where projected; domain and sort are selects and the sort order is stated in words.
- [ ] At 360 px cards are one column with no overflow, targets are 44 px, and axe is clean for serious/critical issues with the detail sheet open.
- [ ] A test names the rotation: a domain that activates mid-run produces a visible card, and a count mismatch is displayed rather than resolved by picking a number.

## Core dependencies (out of scope)

- The candidate set, its ordering and the visible slice size are engine-owned.
- Domain activation timing and which opportunities a domain can produce are engine simulation.
- The documented opportunity count is engine documentation; the UI displays the engine's actual count.
- Opportunity value estimates are engine projections; the UI labels them and never recomputes them.
