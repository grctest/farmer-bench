# Fidelity-level farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/observability/10-fidelity-level-farmer.md`. Focus: the View Fidelity experience - full, noisy, delayed and missing views change only what the player sees, never the farm underneath.

## Player fantasy

You are running the same farm twice - once with a clean view and once with a deliberately imperfect one - and you want to feel the difference without ever doubting the farm. Noisy numbers wobble, a delayed feed shows yesterday's news, a missing slice leaves a gap - but the animals are the same animals, the cash is the same cash, and every action settles against the same world. You want a badge that tells you which lens you are looking through.

## Goals

- **Label the lens**: the player always knows whether the view is Full, Noisy, Delayed or Missing.
- **Full is exact**: the full view matches the raw observation with no extra or missing rows.
- **Noise stays cosmetic**: noisy values wobble, but ids, counts and state do not.
- **Delayed never shows the future**: no record dated after the simulated current day appears.
- **Missing stays consistent**: removed records do not desync totals, counts or derived fields.
- **Settlement is shared**: an action taken under any fidelity settles against the same underlying farm.
- **Make it teachable**: the player can compare the same moment under two fidelities and see exactly what changed.

## Where it appears

- **Guided Farm:** the fidelity badge in the desk header, the "what this lens changes" popover, the noisy-value styling, the delayed-feed date line, the missing-slice notice, and the day-recap fidelity note.
- **Guided Farm:** a compare drawer that shows the same card under Full beside the current lens.
- **Manual:** the fidelity picker in the session setup, plus a "show raw values" toggle for expert inspection.
- **AI cockpit:** the job view records the fidelity level, the slices rewritten, the records delayed or removed, and confirms the settlement hash is unchanged.

## Core loop

1. **Notice** the fidelity badge and its one-line meaning.
2. **Open** the popover to see what this lens changes and what it never changes.
3. **Work** the day normally; noisy values are marked, delayed rows carry their date, missing slices say so.
4. **Compare** a card against the Full view when something looks odd.
5. **Act** - the preview and confirmation are identical under every lens.
6. **See** the settlement: the journal records the same outcome regardless of lens.
7. **Review** the day recap's fidelity note.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open fidelity popover | Desk header badge | - | Explains the current lens and its limits |
| Compare with Full | Card menu | Card | Side-by-side of the current lens and the raw view |
| Show raw values | Manual toolbar | - | Reveals unperturbed numbers for inspection |
| Change lens | Session setup | Full / Noisy / Delayed / Missing | Reloads the same seed under another view |
| Report a mismatch | Popover | - | Files a note when the view contradicts itself |

- The lens is a radio set of exactly the published levels (Full, Noisy, Delayed, Missing), never a typed code; the compare card is picked from the cards on screen, and "show raw values" is an expert toggle that defaults to off and resets each session.

## Screens and panels

- **Fidelity badge:** "Noisy view" with an icon and a one-line meaning - "numbers wobble, the farm does not".
- **Popover:** what changes (values / dates / visibility) and what never changes (state, ids, counts, settlement).
- **Noisy styling:** a subtle dotted underline on perturbed numbers with a "±" marker; the underlying value is not shown in normal play.
- **Delayed feed:** each row carries its own date, and a header line reads "showing up to day 119".
- **Missing-slice notice:** "Cash flow is hidden in this view. The farm still has cash." with the affected card named.
- **Compare drawer:** two columns - current lens and Full - with changed rows highlighted.
- **Empty state:** "This view hides that slice by design." with a compare action.

## Feedback and consequences

- **Before commitment:** the preview is generated from the true state, so the cost and consequence the player confirms are never perturbed.
- **After commitment:** the journal records the true outcome, and the view re-perturbs around it.
- **Noisy:** a perturbed value always keeps its unit and its estimate marker; counts and ids never fluctuate.
- **Delayed:** a record whose date is after the current day is absent, not greyed - and the header says how far behind the feed is.
- **Missing:** totals on the remaining cards still reconcile, and a hidden slice never becomes a zero.
- **Never hide:** the lens itself, a hidden slice, a delayed date, or the fact that settlement is unaffected.
- **Trust:** the player can always reach the Full view for comparison, and the settlement receipt is identical across lenses.
- **Deal labelled:** the preview's cost line carries "from the true state - same under every lens", so the player never wonders whether the Noisy view changed the price.
- **Receipt:** every action under a lens ends in the normal receipt, and the compare drawer can show the Full receipt beside it; the two must match line for line, and any difference is marked as a finding.

## Progression and unlocks

- **New player:** Full only.
- **First evaluation run:** Noisy unlocks with the popover explanation.
- **Mid run:** Delayed and Missing unlock as separate sessions.
- **Later:** the compare drawer and the raw-values toggle.

## Failure and recovery

- "A delayed row shows a future date." -> the row is flagged and the compare drawer shows the true date; the mismatch is reported.
- "A missing slice left a total wrong." -> the card shows "total unavailable in this view" instead of a wrong number.
- "Noisy values changed an id or a count." -> the id is pinned and the count reconciles; the mismatch is reported.
- "An action under this lens settled differently." -> the settlement receipt is shown beside the Full receipt; a difference is a finding, not a retry.
- Every mismatch report stays attached to the day and the lens.

## Workers and automation

Crew and automation behave identically under every lens - the same assignments, the same hours - because only the view changes. The job view shows the lens used for each automated decision, so the player can tell whether a bad choice came from bad information or bad work.

## Accessibility and comfort

- The badge and popover are keyboard reachable; the compare drawer traps focus and restores it.
- Noisy, delayed and missing are icon plus text, never color alone.
- Perturbed numbers keep units and tabular figures.
- Reduced motion removes the compare highlight animation.
- "Fidelity" is explained as "how clear this view is" on first use.
- At 360 px the popover and compare drawer are single-column with no horizontal overflow (the two compare columns stack), and every control keeps a 44 px target.
- Axe is clean (no serious/critical) with the compare drawer open; the badge's accessible name is "View fidelity: Noisy" and matches the visible label.

## Player mental model and learnability

- **Prerequisites:** the student knows the farm state is separate from what they see on screen.
- **Likely misconception:** "A missing number means zero." The missing-slice notice and the compare drawer teach that absent means hidden, not gone.
- **First success:** spotting a noisy value, comparing it with Full, and confirming the farm is unchanged.
- **Teaching order:** Full -> badge -> popover -> Noisy -> Delayed -> Missing -> compare.
- **Safe practice:** practice mode; changing lenses never changes the farm, and the compare drawer is always available.

## Usability risks

- **A perturbed number is taken as settled** - prevention: dotted underline plus "±" marker; recovery: compare with Full.
- **A delayed feed is read as current** - prevention: the header states the feed's day and every row carries its date; recovery: the compare drawer.
- **A missing slice becomes a silent zero** - prevention: the card says "hidden in this view"; recovery: switch to Full.
- **Trust risk: the player believes the lens changed the farm** - prevention: the popover's "never changes" list and the identical settlement receipt; recovery: the receipt comparison.
- **Raw values become the default reading** - prevention: raw values are an expert toggle with a persistent "raw" marker on every revealed number; recovery: toggling off restores the lens.
- **The compare drawer hides which column is which on a phone** - prevention: each column keeps its lens name as a sticky header when stacked; recovery: changed rows are labelled "Noisy" / "Full" inline.

## Emotional experience and pacing

- **Before:** curiosity about how the farm feels through a blurry lens.
- **During:** mild productive uncertainty - the player has to reason rather than read perfect numbers.
- **After:** confidence that the farm held steady underneath.
- **Peak and ending:** the peak is a good decision made from imperfect information; the ending is the identical receipt under two lenses. Remove the fear that the lens is cheating the player.

## Juice and feedback moments

- **Lens change** (level 1): the badge swaps and the cards settle into their new styling; reduced motion: instant swap; sound: none.
- **Compare reveal** (level 2): changed rows highlight side by side; reduced motion: static highlight; sound: none.
- **Identical settlement under two lenses** (level 3): the two receipts line up with a check; reduced motion: static check; sound: quiet chime, opt-in.

## Open questions

- How much noise is instructive before it just feels unfair?
- Should the player ever be able to lift the lens mid-day, or is the session fixed for fairness?
- Is "fidelity" the right word for students, or should it be "view clarity"?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The fidelity badge names the current lens on every affected surface.
- [ ] The Full view matches the raw observation exactly.
- [ ] Noisy values never change state, ids or counts.
- [ ] A delayed view never shows a record dated after the current day.
- [ ] A missing view never desyncs totals, counts or derived fields.
- [ ] An action under any lens settles against the same underlying state as Full.
- [ ] The compare drawer shows the same card under the current lens and Full.
- [ ] The lens is chosen from the published radio set, and every affected surface names the current lens.
- [ ] The preview's cost line is labelled as coming from the true state and is identical under every lens.
- [ ] Each action under a lens ends in a receipt, and the compare drawer can show the Full receipt beside it.
- [ ] At 360 px the popover and the stacked compare drawer have no horizontal overflow and controls keep 44 px targets.
- [ ] Axe reports no serious or critical violations with the compare drawer open; the badge's name matches its visible label.

## Core dependencies (out of scope)

- The perturbation rules for each fidelity level are engine-owned.
- Which slices each level rewrites is engine contract.
- The raw observation and the settlement are engine outputs; the UI displays both and never recomputes them.
- If a lens changes state or settlement, that is an engine fix, not a UI disclaimer.
