# Information-staleness farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/information/05-information-staleness-farmer.md`. Focus: the Guided Farm experience of being warned that advice or imagery is going stale before it expires, and having a clear, working way to refresh it.

## Player fantasy

You are the farmer with a wall of notes, printouts and aerial photos, each with a date pencilled in the corner. You want to trust the ones that are still good, see the ones that are aging, and get a nudge before a stale map leads you wrong - not after. And when the nudge comes, it should tell you exactly which tool to reach for.

## Goals

- **Know the date of everything:** every advice and imagery record shows when it was made and when it expires.
- **See staleness early:** a record moves from fresh to aging to expiring before it becomes unusable, with a visible countdown.
- **Refresh in one step:** each warning names the action that refreshes or replaces the item.
- **Protect decisions:** acting on an expired record should be prevented or clearly warned, never silent.
- **Close the loop:** after a refresh, the record's date resets and the warning clears.
- **Stay honest:** if a record has no expiry or no refresh tool, the card says so instead of pretending.

## Where it appears

- **Guided Farm:** the Records desk expiring shelf, the imagery alert on the field card, the record detail drawer and the refresh action chip.
- **Manual:** the refresh and imagery forms with a record picker and a date filter - brief.
- **AI cockpit:** the record reads with their dates and the refresh calls that followed - brief.

## Core loop

1. **Notice** the aging badge on the expiring shelf: two records, one expiring tomorrow.
2. **Open** a record and read its made date, expiry date and days left.
3. **Decide** whether to refresh now, plan it for tomorrow, or let it lapse.
4. **Refresh** through the named tool and see the preview of what will be replaced.
5. **Confirm** the refresh and watch the date reset.
6. **Check** the field card: the imagery alert is gone and the advice is marked current.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open a record | Expiring shelf | Record | Shows made date, expiry date, days left and refresh tool |
| Refresh advice | Record drawer | Record | Replaces the advice with a fresh read |
| Refresh imagery | Imagery alert | Field | Requests a new image for the field |
| Plan a refresh | Record drawer | Day | Adds a plan-queue chip for the chosen day |
| Filter by status | Expiring shelf | Fresh/Aging/Expiring | Narrows the shelf |
| View the source | Record drawer | Record | Opens the item's origin and history |

- **Control specificity:** the status filter is a segmented control (Fresh / Aging / Expiring / Expired) with counts; "Plan a refresh" is a day picker bounded to the record's expiry window and defaults to the day before expiry.
- **Bounds, units, defaults:** days-left is a read-only whole number and never an editable field; the refresh cost is shown with a currency unit and defaults to the record's published cost.
- **Picker over id:** records are opened from their shelf rows and the refresh tool comes from the record itself, so no record id or tool name is typed; a planned refresh carries the record's name and expiry date into the plan chip.

## Screens and panels

- **Expiring shelf:** one row per record with a status chip (Fresh, Aging, Expiring, Expired), a days-left count and the refresh action.
- **Record detail drawer:** the content, the made date, the expiry date, a plain sentence ("this map is 9 days old and expires in 2"), and the refresh button.
- **Imagery alert:** a field-card banner "This image is about to expire - refresh to keep the crop check accurate" with the refresh action inline.
- **Refresh preview:** what will be replaced, what it will cost, and the expected date of the new record - labelled as expected.
- **Empty state:** "Nothing is expiring. Records appear here as soon as they are old enough to matter."
- **Unavailable state:** "This record has no expiry date, so it stays until you replace it."

## Feedback and consequences

- **Before commitment:** the refresh preview names the record, the cost, and the fact that the old copy will be kept in history.
- **After commitment:** a journal line "Refreshed field 4 imagery on day 18; the previous image is in history", and the status chip returns to Fresh.
- **Warnings:** "You are about to use an expired soil map" appears in the action dialog, with the expiry date.
- **Never hide:** the made date, the expiry date, the days left or the fact that a refresh is a paid action.
- **In-dialog receipt:** the refresh dialog keeps a receipt - record, cost paid, made and expiry dates before -> after - with a "Keep browsing" action; the imagery alert's inline refresh shows the same receipt.
- **The deal is visible before commitment:** the refresh preview names the record, the cost, the old copy kept in history and the expected new date (labelled expected) above the button.

## Progression and unlocks

- **New player:** one advice record with a long expiry, so the date line is easy to learn.
- **Early:** imagery arrives and the first pre-expiry alert fires.
- **Mid:** several records age at once, and the shelf needs filters.
- **Later:** planned refreshes and history browsing make staleness a schedule rather than a surprise.

## Failure and recovery

- "That record has already expired. Refresh it before acting." -> the action dialog offers the refresh.
- "No refresh tool is available for this record." -> an honest note with the next best action.
- "You cannot afford this refresh." -> the shortfall is shown and the record stays on the shelf.
- "This refresh failed; the old record is still valid until its expiry." -> nothing is lost.
- Every failed refresh keeps the old record and its dates intact.

## Workers and automation

- Refreshing imagery may be a work order for a hand or a drone; the panel shows who is assigned and the expected day.
- An automation may remind the player, but it never refreshes a record without a confirmation.
- The plan-queue chip shows the record, the day and the assigned worker, so a later shift understands the job.

## Accessibility and comfort

- Status is a word plus an icon plus a colour, never colour alone; the days-left count is text.
- Dates are read as "made day 9, expires day 20" - never a raw timestamp for screen readers.
- The shelf and drawer are keyboard navigable, with focus returning to the row after a refresh.
- Reduced motion: the countdown does not tick; it updates once per day.
- The refresh button states its cost in the label when the cost is known.
- A tooltip explains "expires" once as "after this day the record may be wrong and the game will warn you".
- Keyboard path: shelf -> record row -> drawer -> Refresh -> confirm, with Escape closing the drawer and focus returning to the row.
- At 360 px the shelf rows wrap (status chip, days left, Refresh) with no horizontal overflow; Refresh and Plan are 44 px targets; axe reports no serious or critical violations with the drawer open.

## Player mental model and learnability

- **Prerequisites:** the student knows information gets old and that an old map can mislead.
- **Likely misconception:** "If it is still on my desk, it is still true." The record card pairs every item with its date and status.
- **First success:** refreshing one expiring record and seeing the warning vanish.
- **Teaching order:** what a record is -> when it was made -> when it expires -> what the warning looks like -> how to refresh.
- **Safe practice:** Practice mode where records age faster and refreshes are free, so the whole cycle fits in one session.

## Usability risks

- **The warning arrives only after expiry** - prevention: the shelf shows Aging and Expiring states with a countdown; recovery: an expired record still offers a refresh and a warning before use.
- **The alert names no usable action** - prevention: every alert carries its refresh button or says why none exists; recovery: the record drawer links to the nearest valid tool.
- **A refresh is mistaken for a free undo** - prevention: the cost is in the button and the preview; recovery: history keeps the old record.
- **Trust risk: a fresh-looking image is assumed to be new** - prevention: the made date is always beside the image; recovery: the detail drawer shows the full date history.
- **Refresh is disabled with no reason** - prevention: an unaffordable or tool-less refresh stays on the card with "no cash" or "no refresh tool" and names the next best action; recovery: the drawer links to the nearest valid tool.
- **A missing expiry date is read as expired** - prevention: "no expiry" is its own word, never a red Expired chip or a 0-day countdown; recovery: the card explains it stays until replaced.

## Emotional experience and pacing

- **Before:** mild housekeeping pressure, the feeling of a desk that needs tidying.
- **During:** a quick, competent decision - refresh now or plan it.
- **After:** relief when the warning clears and the field card looks current again.
- **Peak and ending:** the peak is catching an expiring map the day before a big decision; the ending is a shelf with no surprises. Remove the anxiety of not knowing which record is stale.

## Juice and feedback moments

- **Record goes expiring** (level 1): the status chip turns amber with the days-left number; reduced motion: same; sound: none.
- **Refresh completes** (level 2): the record flips to Fresh and the date resets with a small stamp; reduced motion: static stamp; sound: a soft paper turn, opt-in.
- **Imagery alert cleared** (level 2): the field banner folds away; reduced motion: it disappears; sound: none.

## Open questions

- How much lead time before expiry is helpful rather than nagging?
- Should an expired record block an action or only warn?
- Do students read a countdown better than a date pair?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every advice and imagery record shows its made date and expiry date.
- [ ] A pre-expiry warning names the refresh action, and the action works.
- [ ] Using an expired record is warned about or blocked, never silent.
- [ ] A record without an expiry or refresh tool shows an honest state.
- [ ] No record id, tool name or raw timestamp appears on the shelf or in the drawer; records open by name and dates read as "made day 9, expires day 20".
- [ ] The planned-refresh day is bounded and defaulted, the cost is unit-labelled, and the preview shows what is replaced and kept before commitment.
- [ ] The refresh receipt shows made and expiry before -> after, and the status chip returns to Fresh.
- [ ] An expired record still offers a refresh and warns before use, and history keeps the old copy.
- [ ] At 360 px the shelf and drawer have no horizontal overflow, targets are 44 px, and axe is clean with the drawer open.

## Core dependencies (out of scope)

- Expiry arithmetic and the refresh tools are engine-owned; the UI displays the dates the engine publishes and never computes its own expiry.
- Imagery alerts come from the engine's imagery system; the UI presents them and links to the refresh action it is given.
- Any record the engine does not date keeps an honest "no expiry" state instead of a UI guess.
