# Bankruptcy terminal freeze farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/integrity/13-bankruptcy-terminal-freeze-farmer.md`. Focus: the Guided Farm / evidence-view experience of a bankrupt season freezing settlement and blocking further calls identically in the snapshot, the dispatcher and scoring.

## Player fantasy

You are the operator at the end of a hard season. When the bank calls the note, the farm must stop cleanly and tell the same story everywhere - in the save, in what you can still call, and in the score. You want no path that keeps spending after the end, and no cheerful "completed" where the truth is "bankrupt".

## Goals

- **Say it plainly:** the terminal status and the bankruptcy reason in ordinary words, on the day it happens.
- **Freeze settlement:** no posting, sale or settlement changes cash or ledger after the terminal moment.
- **Keep reads open:** reflection and status calls still work so the player can understand what happened.
- **Agree everywhere:** the live run, the persisted snapshot and the scoring outcome say the same thing.
- **Refuse overrides:** a caller-supplied "completed" outcome cannot replace bankruptcy.
- **Leave a report:** a terminal report with reason, final cash, final NAV and the blocked calls.

## Where it appears

- **Guided Farm / evidence view:** the End of Season card, the Terminal banner, the blocked-action notice, and the Integrity desk's Outcome Consistency table.
- **Manual:** the read-only status form - brief.
- **AI cockpit:** the job view's blocked call rows with the terminal reason - brief.

## Core loop

1. **Notice** the terminal banner: "Season ended: bankruptcy - cash was short by $X on the loan payment."
2. **Choose** a remaining action: read the status, or open the outcome report.
3. **Confirm** that nothing settles: settlement buttons are disabled and state their reason.
4. **See** the same outcome in three places: live run, snapshot and score.
5. **Plan** next: export the terminal report, or start a new season.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open terminal status | End of Season > Status | - | Reason, day, final cash and NAV |
| Read the reason | Banner > Why | - | Plain-language cause and the loan involved |
| Attempt a settlement | Finance > Settle (disabled) | - | Blocked with "season is over" |
| Inspect the snapshot | Outcome table > Snapshot | - | The persisted terminal outcome |
| Inspect the score | Outcome table > Score | - | The scored outcome and its basis |
| Probe a caller override | Outcome table > Override probe (labelled test) | "completed" | The resolved outcome stays bankrupt |
| Export terminal report | Banner > Export | - | Reason, outcomes and blocked calls |
| Start a new season | Banner > New season | Seed, ruleset (defaults to the same ruleset) | A fresh run, with the terminal report kept |

## Screens and panels

- **Terminal banner:** reason, day, final cash, final NAV, and a quiet "season over" label.
- **Blocked action card:** what was attempted, why it was blocked, and what still works.
- **Outcome consistency table:** three rows - snapshot, dispatcher, scoring - with one expected outcome.
- **Override probe:** the supplied outcome beside the resolved outcome, with the winner named.
- **Final report:** the season summary with the terminal outcome at the top.
- **Empty state:** "No terminal season yet. This report appears when a season ends."

## Feedback and consequences

- **Before commitment:** the banner appears as soon as the reason exists, before any further action.
- **After commitment:** a blocked call returns "Season is over. Settlement is closed." and no numbers move.
- **Warnings:** "These views disagree" is a red finding with all three values.
- **Never hide:** a settlement that moved cash after bankruptcy, or a view that still says "active".
- **Deal before commitment:** every disabled settlement names the terminal reason and what still works on its face, before it is focused or clicked.
- **Receipt:** the terminal report stays: "Bankrupt - loan payment short by $X on day 214 - cash $Y, NAV $Z", with the blocked calls listed, until dismissed or exported.

## Progression and unlocks

- **New player:** the banner and the reason at the terminal moment.
- **Mid game:** the consistency table after opening the report.
- **Later:** the override probe, once the player has read one terminal report.

## Failure and recovery

- "The season is over. You can read the farm, but you cannot post, sell or settle." -> read-only actions remain.
- "Snapshot says bankrupt; score says completed." -> that is a finding; keep all three views.
- "The bankruptcy reason is unavailable." -> shown as "unavailable", never "completed".
- The run is kept; starting a new season is one clear action.

## Workers and automation

The crew are idle at the terminal moment, and the card says so. No automation may settle on a bankrupt farm.

## Accessibility and comfort

- The terminal tone is calm and plain; no red flash, no failure sound by default.
- The reason is a full sentence, with the loan and amount named.
- Outcome agreement is icon + word, never colour alone.
- The report is keyboard navigable; the disabled settlement control explains itself on focus.
- Reduced motion: the banner is static; sound is opt-in.
- Keyboard path: the banner's Why and Report actions come first in tab order; disabled settlement controls stay focusable and read their reason; Escape closes the report and returns focus to the banner.
- 360 px: the three-row outcome table stacks view over outcome with no horizontal scroll; the report and new-season buttons are 44 px targets.

## Player mental model and learnability

- **Prerequisites:** the student knows a season can end in failure and that debts come due.
- **Likely misconception:** bankruptcy is just a negative balance and play continues. The banner says the season is over, and the disabled controls agree.
- **First success:** reading the reason and knowing exactly what still works.
- **Teaching order:** banner -> reason -> blocked action -> three-way consistency -> override probe.
- **Safe practice:** none - terminal is terminal - but a practice season can be started in one click.

## Usability risks

- **A settlement still moves cash** - prevention: disabled controls with a reason; recovery: file the finding.
- **Different outcomes in different views** - prevention: the consistency table; recovery: keep all three and report.
- **A caller override wins** - prevention: the override probe shows the resolved outcome; recovery: report the mismatch.
- **Trust risk:** a "bankrupt" banner with a score that says completed - prevention: the three-way compare; recovery: the terminal report.
- **Settlement buttons look enabled until clicked** - prevention: visibly disabled with the reason on the face; recovery: the blocked-action card lists what still works.
- **A missing outcome is read as "completed"** - prevention: "unavailable" as its own value in all three rows; recovery: the export names the gap rather than filling it.

## Emotional experience and pacing

- **Before:** resignation - the season was hard.
- **During:** clarity as the reason and the remaining options are laid out.
- **After:** closure when all three views agree.
- **Peak and ending:** the peak is the three views agreeing; the ending is a clean final report and an offer to start again. Remove shame and ambiguity.

## Juice and feedback moments

- **Terminal banner** (level 1): a quiet static card; reduced motion: same; sound: none.
- **Settlement blocked** (level 1): a firm "closed" stamp; reduced motion: same; sound: none.
- **Three views agree** (level 2): one outcome line across the table; reduced motion: static; sound: one soft tone, opt-in.

## Open questions

- Should bankruptcy be framed to students as failure, a lesson, or both?
- Should the final NAV be shown at the terminal moment, or only in the report?
- What is the right tone - neutral, supportive, or direct?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The bankruptcy reason is shown in plain language at the terminal moment.
- [ ] Settlement calls cannot change cash or ledger after bankruptcy.
- [ ] The snapshot, dispatcher and scoring outcomes agree.
- [ ] A caller-supplied "completed" outcome cannot override bankruptcy.
- [ ] An unavailable outcome says "unavailable", never "completed".
- [ ] The terminal banner names the reason, the loan and the shortfall in one sentence, on the day it happens.
- [ ] Every settlement control after the terminal moment is disabled with a visible reason and moves no numbers.
- [ ] The outcome table shows snapshot, dispatcher and scoring side by side with a worded agreement verdict.
- [ ] The override probe shows the supplied "completed" beside the resolved bankrupt outcome and names the winner.
- [ ] A test would fail if a settlement changed cash after bankruptcy.

## Core dependencies (out of scope)

- Bankruptcy detection, terminal call guards and scoring are engine authority; the UI displays one resolved outcome and never decides it.
- The persisted terminal snapshot belongs to the store; the table compares what it says with the live and scored values.
- If the terminal outcome is not published, the report keeps an honest unavailable state.
