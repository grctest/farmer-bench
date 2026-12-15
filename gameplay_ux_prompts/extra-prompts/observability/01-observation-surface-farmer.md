# Observation-surface farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/observability/01-observation-surface-farmer.md`. Focus: the Farm Desk experience of seeing every actionable slice of the farm - readiness, pending inputs, cash flow and active domains - each with the tool that can act on it, on a seeded run.

## Player fantasy

You open the farm desk at dawn and the whole farm is legible: the herd wants something, the crew is blocked on something else, two inputs are owed, cash is committed, and a domain you have never touched is now active. Every line tells you what it is, how fresh it is, and the one thing you can do about it - nothing important lives only in the machinery.

## Goals

- **See every actionable slice**: herd readiness, crew readiness, pending inputs, cash flow and each active domain appear on the desk, not just in engine state.
- **Act from what you see**: every actionable slice names an enabling action before the player decides, not after a failed attempt.
- **Know how fresh it is**: a cached view is stamped with the phase it was built and never masquerades as live.
- **Cover the whole farm**: every active domain has a slice; a domain with no slice is shown as a gap, not silently omitted.
- **Stay honest about the unknown**: a value the engine does not publish reads "not reported", never a guessed number.
- **Learn the shape of the farm**: the desk teaches which parts of the farm exist and which of them need the player today.

## Where it appears

- **Guided Farm:** the Farm Desk "Needs you" queue, the readiness card, the pending-inputs card, the cash-flow strip, the domain strip, the slice drawer, and a journal line whenever the desk refreshes.
- **Guided Farm:** a stale-phase banner above the desk when the cached view predates the current phase.
- **Manual:** the observe form with entity pickers for herd, crew, input and domain, a phase picker, and a "show cached / show live" toggle.
- **AI cockpit:** the job view lists each observe call, how many slices were returned, which state fields were dropped, and the phase stamp of every cached response.

## Core loop

1. **Notice** the desk header: day, phase, cash, and the phase stamp of the view.
2. **Scan** the "Needs you" queue - each row is an entity, a state, a due point and a verb.
3. **Open** one slice to see its fields, its source (live or cached) and the enabling tool.
4. **Choose** the verb or jump to the tool; the alternative actions stay visible.
5. **Confirm** in the action dialog after a preview of cost and consequence.
6. **See** the result: the slice updates, the queue shortens, a journal line records the change.
7. **Plan** the next step - pin a slice, refresh a stale view, or wait for the next phase.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Refresh the desk | Farm Desk header | - | Rebuilds every slice for the current phase; keeps old values visible until new ones arrive |
| Open a slice | Farm Desk row | Slice (herd, crew, inputs, cash, domain) | Drawer with fields, source, phase stamp and enabling tool |
| Jump to the enabling tool | Slice drawer | Action | Opens the matching guided form with the entity preselected |
| Pin a slice | Slice drawer | Slice | Keeps it at the top of the desk across phases |
| Toggle cached / live | Desk header | View mode | Swaps the saved snapshot for the current observation without hiding the timestamp |
| Report a missing slice | Domain strip | Domain | Files a coverage note and shows what the engine does report |

- Entity jump targets (herd, worker, input, domain) are pickers from the served context with a human label and their current state, and the phase picker lists named phases - the observe form never takes a typed id.
- The cached/live toggle defaults to cached until the player asks for live, and the "show cached / show live" control is a two-option group with the current choice announced, not a bare checkbox of unclear polarity.

## Screens and panels

- **Desk header:** day, phase, cash with units, and a freshness stamp - "Built at morning, day 12", amber once the phase has moved.
- **"Needs you" queue:** one row per actionable item - entity, plain-language state, due point, enabling verb. Empty state: "Nothing needs you this phase. Next check: evening." with a link to the full desk.
- **Readiness card:** a herd row and a crew row, each ready / busy / blocked with a reason and - when blocked - the alternative that still works.
- **Pending inputs card:** input, quantity, needed-by day, and the ordering action; an input with no supplier shows "no supplier yet" and the unlock that would provide one.
- **Cash-flow strip:** cash today, committed, expected - each number labelled settled or estimate, with units.
- **Domain strip:** one chip per active domain linking to its slice; inactive domains stay visible but greyed with "not active yet".
- **Slice drawer:** field list, source badge (Live / Cached at phase N), last-changed day, enabling tool, and a "why this is here" line.
- **Coverage gap card:** "The engine does not report [slice] for [domain] yet." plus what is known and a report action.

## Feedback and consequences

- **Before commitment:** the slice drawer names the cost, the affected entity and the expected result of the enabling action; a refresh is free and says so.
- **After commitment:** a journal line - "Desk refreshed, evening phase: 2 slices changed" - and the changed rows briefly highlighted.
- **Staleness:** a cached slice keeps its timestamp visible and turns amber the moment the phase advances; it is never replaced by a blank.
- **Estimates:** projected cash and expected yields carry an estimate label and a "how calculated" tooltip; settled values do not.
- **Never hide:** a missing slice, a cached value, a blocked capability, or an estimate dressed as a settlement.
- **Trust:** every count on the desk can be expanded to the rows it came from, and the header total always matches the visible rows.

- **In-dialog receipt:** a slice action ends on a receipt with the outcome line, the changed fields, and the new phase stamp - "Herd fed: readiness now ready - desk rebuilt at evening, day 12" - with "Back to the desk" and a view of the journal line.
- **The deal is visible before commitment:** the slice drawer's action preview shows cost, affected entity, expected result and whether the desk will refresh afterwards, before the player jumps to the tool.

## Progression and unlocks

- **New player:** three slices - cash, herd readiness, one active domain - and a single verb per row.
- **First week:** crew readiness and pending inputs appear; pinning unlocks after the first stale snapshot is noticed.
- **Mid season:** all active domains get slices; the cached/live toggle unlocks.
- **Later:** the coverage summary shows every domain that has ever been active and whether each had a slice, turning the desk into a seasonal audit trail.

## Failure and recovery

- "This slice is from the morning phase." -> the drawer shows the phase stamp and a Refresh action; old values stay readable until the new ones land.
- "There is no tool for this state yet." -> the row says so plainly, offers the nearest valid action, and files a coverage note instead of inventing a button.
- "That domain has no slice." -> the domain chip reads "not reported" and links to what the engine does expose for it.
- "Refresh failed." -> the previous view stays on screen with its timestamp and a Retry action; nothing is silently blanked.
- Every rejection stays in the journal with a plain-language reason and the next valid action.

## Workers and automation

The crew row names who is idle, busy or blocked and why; an automation job shows its last run, what it changed, and the slices it touched. The desk never claims a job ran when it did not - a skipped job appears as a skipped job with its reason.

## Accessibility and comfort

- Each desk section is a landmark; arrow keys move between slices, Enter opens, Escape returns focus to the row.
- Ready / busy / blocked / stale are icon plus text, never color alone.
- Numbers use tabular figures and units; estimates are visually distinct from settled values.
- Reduced motion turns off row highlights and count-ups; sound is opt-in and never the only channel.
- 8th-grade copy: "cached" is explained as "a saved copy from earlier", and domain jargon gets a first-use tooltip.

- Keyboard path: the queue is a list with Tab between sections, Enter opens a slice, Escape closes the drawer and returns focus to its row, and the refresh button is reachable from the header without leaving the desk.
- 360 px: the domain strip wraps to multiple rows and the cash-flow strip stacks, with no horizontal overflow; queue rows and the refresh control are 44 px; axe is clean for serious/critical issues on the desk and with the drawer open; a stale row's name includes the word "stale" that is visible on it.

## Player mental model and learnability

- **Prerequisites:** the student knows a day has phases and that the farm keeps changing between them.
- **Likely misconception:** "If it is not on the desk, nothing is happening." The correction: the desk shows what needs the player; the full inventory is one layer down, and an empty queue never means an unchanged farm.
- **First success:** spotting one blocked chore and jumping straight from its row to the tool that clears it.
- **Teaching order:** cash -> herd readiness -> pending inputs -> domain strip -> cached versus live -> coverage gaps, each introduced when it first has content.
- **Safe practice:** practice mode, pinned slices, and a refresh that costs nothing - the player can explore the desk without moving the clock.

## Usability risks

- **A cached slice is read as live** - prevention: a phase stamp on every slice and an amber stale state; recovery: one-click refresh that keeps the old values visible until the new arrive.
- **A "ready" badge hides a blocked capability** - prevention: blocked outranks ready and names the missing capability plus an alternative; recovery: the alternative is one jump away.
- **An active domain silently has no slice** - prevention: the domain strip lists every active domain and marks gaps; recovery: a coverage note with what is known.
- **Trust risk: projected cash looks settled** - prevention: estimate label, dashed underline and a calculation tooltip; recovery: expand to the underlying rows and their dates.

- **A blocked row's verb is disabled with no reason on its face** - prevention: the blocked reason and the working alternative are printed on the row, and the disabled verb keeps a text reason; recovery: the alternative is one jump away.
- **A missing slice is read as zero activity** - prevention: a gap reads "not reported", never "0", and the coverage note says what is known; recovery: the domain chip links to whatever the engine does expose.

## Emotional experience and pacing

- **Before:** a morning scan with mild vigilance - what changed while I slept?
- **During:** quick triage; each row is a small, legible decision rather than a hunt through menus.
- **After:** confidence that nothing actionable is hiding, even when the queue is not empty.
- **Peak and ending:** the peak is catching a blocked chore before it costs anything; the ending is the evening beat when the desk reconciles. Remove the feeling of digging through the machinery to find out what is wrong.

## Juice and feedback moments

- **Slice refresh** (level 1): changed rows settle with a short highlight and an "updated" tag; reduced motion: the tag alone; sound: none.
- **Blocked chore cleared** (level 2): the row leaves the queue and the count drops; reduced motion: instant removal; sound: soft tick, opt-in.
- **Season coverage summary** (level 3): every domain that was active appears once with a check or a gap; reduced motion: static list; sound: quiet chime, opt-in.

## Open questions

- How many slices fit on the desk before it becomes a second full inventory that the player stops reading?
- Should the morning desk lead with money or with readiness, given that students check one and ignore the other?
- What is the right freshness threshold - one phase, one day, or "until the underlying entity changes"?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every actionable slice on the desk names an enabling action, or explicitly states that none exists.
- [ ] Cached slices show the phase they were built and are visually distinct from live ones.
- [ ] Every active domain appears in the domain strip, with a slice link or a visible gap.
- [ ] A value the engine does not publish shows an honest "not reported" state instead of a UI estimate.
- [ ] Readiness, pending inputs and cash flow each appear with units and settled/estimate labels.
- [ ] The desk header count always matches the visible rows.
- [ ] Every slice action ends in an in-dialog receipt with the changed fields and the new phase stamp.
- [ ] Entity jump targets are pickers with state, and cached/live is an explicit two-option choice; no typed id is required.
- [ ] At 360 px the strips stack without overflow, targets are 44 px, and axe is clean for serious/critical issues on the desk and drawer.
- [ ] A test names the freshness rule: a cached slice built in the morning shows its stamp and turns stale when the phase advances, while a live refresh replaces values without blanking the old ones on failure.

## Core dependencies (out of scope)

- The observation contract decides which state fields exist and which carry an enabling tool; the UI displays them and never recomputes them.
- Cache keys, invalidation and per-phase freshness are engine-owned.
- Herd and crew readiness, pending inputs and cash-flow figures are engine settlement outputs.
- If a state field never reaches the observation, that is an engine fix, not a UI estimate.
