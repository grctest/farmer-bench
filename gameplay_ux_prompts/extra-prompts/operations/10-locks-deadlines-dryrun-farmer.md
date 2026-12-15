# Locks-deadlines-dryrun farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/operations/10-locks-deadlines-dryrun-farmer.md`. Focus: the farm office has guardrails - a sticky lock after repeated mistakes, a visible clock on every deadline, and a what-if preview before commitment.

## Player fantasy

You work at a desk with good manners. If you fumble the same action three times, the drawer locks itself for a while and tells you exactly when it opens. Every deadline is pinned where you can see it. And before anything irreversible, you can lay the action on the table as a preview and see what would change - without changing it.

## Goals

- **Visible guardrails:** active locks and upcoming deadlines are on screen before the player acts.
- **Honest lock metadata:** a locked action says which phase unlocks it, not just "locked".
- **Preview first:** any action that can be previewed offers a dry run that leaves live state untouched.
- **Faithful preview:** the preview shows the same result, cost and warnings as the real action would.
- **Clear boundaries:** only tools that are genuinely safe to preview offer the button; the rest say why not.
- **Learning:** the student learns to check the clock and try a preview before committing.

## Where it appears

- **Guided Farm:** the Desk rail with deadline chips and a lock banner, the Preview button in every action dialog, and the preview panel with its no-change stamp. The three-strike counter appears on the action's own card.
- **Manual:** the tool form's dry-run toggle and the lock/deadline readout in the session bar - brief.
- **AI cockpit:** each call's result code, lock metadata and whether a dry run was used - brief.

## Core loop

1. **Notice** the deadline chips and any lock banner before choosing an action.
2. **Choose** an action, then decide between Preview and Commit.
3. **Preview** in the dry-run panel: expected result, cost, warnings and "nothing has changed".
4. **Commit** if the preview is good, or close it and adjust the inputs.
5. **See** the result, the updated deadlines and the strike counter reset or advance.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Preview an action | Action dialog > Preview | Same inputs as commit | A faithful preview panel; no live change |
| Commit an action | Action dialog > Commit | Inputs | The real result, with a receipt |
| Inspect a lock | Lock banner | - | Why it locked, attempts used and the unlocking phase |
| Open a deadline | Deadline chip | - | What is due, when and what happens if missed |
| Close a preview | Preview panel | - | Returns to the unchanged dialog |
| Retry after a lock | Locked action | - | Refused until the phase, with the same explanation |

- Preview and Commit share one form: the same inputs, the same validation, and a Preview button that is never disabled without a visible reason ("can't preview - depends on a hidden draw").
- Deadline chips are bounded to what the engine publishes - due day, days remaining - and never show a negative or zero day when the count is merely unknown.

## Screens and panels

- **Lock banner:** "This action is locked until the next phase. 3 attempts used." with the phase named and a link to the deadline rail.
- **Deadline rail:** chips with "Harvest by day 40 - 6 days left", sorted by urgency; clicking opens the detail.
- **Preview panel:** a distinct frame with a dashed border, a "Preview - nothing has changed" stamp, the would-be result, cost and affected entities.
- **Strike indicator:** three dots on the action card, filled as attempts fail, with "one more and this locks".
- **Post-preview state:** the farm cards behind the panel are visibly unchanged; closing returns focus to the dialog.
- **Empty state:** "No deadlines this week. The desk is clear."

## Feedback and consequences

- **Before commitment:** the preview shows the exact result and cost, and the commit button repeats the key number.
- **After commitment:** the receipt and the updated deadline rail; the strike dots clear on success.
- **Locked attempt:** "Locked until Evening. You can still read, plan and preview." - and preview really still works.
- **Never hide:** the unlocking phase, the deadline consequence, or a preview that cannot be produced - "This action can't be previewed because [reason]" rather than a disabled button with no explanation.
- **In-dialog receipt:** both Preview and Commit end in the dialog - the preview panel with its no-change stamp and "Commit this" / "Back to the form", and the real result with its cost, affected entities and updated strikes - never a toast that leaves the player guessing.
- **Deal visible before commitment:** the commit button repeats the preview's key number (cost, round, affected entity count) so the preview and the commitment agree on the same screen.

## Progression and unlocks

- **New player:** deadline chips and the Preview button on one safe action.
- **First lock:** the banner and strike dots are introduced after repeated failures, with a gentle explanation.
- **Mid game:** previews on more actions and the deadline detail.
- **Later:** planning a day around deadlines and lock cooldowns.

## Failure and recovery

- "This action is locked until the next phase." -> the phase and the still-available reads and previews are listed.
- "This action can't be previewed - it depends on a hidden draw." -> the reason is shown and commit remains available with a warning.
- "That deadline passed while you were deciding." -> the consequence is shown with the next available action.
- "The preview couldn't be completed. Nothing has changed." -> the failure is in the journal with its code.
- A failed or locked attempt never changes state and never consumes a preview.

## Workers and automation

A lock can apply to a crew action as well as a player action; the banner names the affected tool and whether a crew member or the player triggered it. Deadline chips include crew-dependent work ("Harvest needs 4 crew hours by day 40"). A preview shows which crew would be bound, without binding them.

## Accessibility and comfort

- Locks and deadlines are icon plus text plus a date; never color alone.
- The preview panel is announced as "Preview, no changes applied" and is dismissible with Escape.
- Strike dots have a text equivalent ("2 of 3 attempts").
- Countdowns use tabular figures with units.
- Reduced motion: the preview appears without a zoom; the lock banner does not shake.
- Sound is opt-in: a soft lock click and a gentle preview whoosh.
- Keyboard: Escape closes the preview and returns focus to the dialog's first field, the lock banner is reachable and readable, and Preview / Commit are both one Tab apart with Enter to activate.
- At 360 px the deadline chips scroll as a single wrapping row and the preview panel's result/cost list stacks with no horizontal overflow; the strike dots carry their text equivalent at every width.

## Player mental model and learnability

- **Prerequisites:** the student knows actions can fail and some work is due by a day.
- **Likely misconception:** "A lock means I can't do anything" or "Preview is the same as doing it." The banner lists what still works, and the preview stamp is explicit.
- **First success:** previewing an action, seeing the result, and confirming nothing changed.
- **Teaching order:** deadline chip -> preview -> commit -> failure -> strike dots -> lock banner -> unlock.
- **Safe practice:** Practice mode; previews are free and locks expire with the phase.

## Usability risks

- **A lock hides what still works** - prevention: the banner lists reads and previews as available; recovery: the locked action links to alternatives.
- **A preview secretly mutates state** - prevention: the panel shows the unchanged cards behind it and a no-change stamp; recovery: a diff of the session before and after the preview is available in the receipt.
- **The lock has no unlocking time** - prevention: `lockedUntilPhase` is displayed when the engine provides it; recovery: otherwise "until the next phase" with the phase name.
- **Trust risk - the preview disagrees with the commit** - prevention: both use the same input snapshot and the preview is labeled as the engine's dry run; recovery: "Report a mismatch" keeps the inputs and the result.
- **Preview is disabled with no visible reason** - prevention: the button carries "can't preview - [reason]" and commit stays available with a warning; recovery: the reason links to the dependency it names.
- **A missing days-remaining reads as due today** - prevention: an unpublished countdown shows "due day 40" without a fake number; recovery: the deadline detail states what the engine knows.

## Emotional experience and pacing

- **Before:** attentiveness - the desk is asking for care.
- **During:** safety while previewing; mild friction at a lock, never punishment.
- **After:** confidence on commit; patience on a lock with a clear reason.
- **Peak and ending:** the peak is a preview that prevents a mistake; the ending is a cleared deadline rail. Remove shame from the lock experience.

## Juice and feedback moments

- **Preview opens** (level 1): the dashed frame draws around the would-be result and the stamp lands; reduced motion: static frame; sound: a soft page turn, opt-in.
- **Lock engages** (level 1): the strike dots fill and the drawer handle turns; reduced motion: static dots and banner; sound: one low click, opt-in.
- **Lock releases** (level 2): the banner clears and the action's button returns; reduced motion: instant return; sound: a short unlocking chime, opt-in.

## Open questions

- Should previews ever count toward the three-strike lock?
- Are deadlines a student-facing mechanic or an operator setting?
- How much of the lock rule should be explained up front versus learned by encounter?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A locked action names the phase that unlocks it, when the engine provides it.
- [ ] Deadlines are visible before the player acts, with days remaining and the consequence.
- [ ] A dry run returns a faithful preview and leaves live state unchanged.
- [ ] Only tools the engine marks as dry-runnable offer a preview, and the rest explain why not.
- [ ] Observations reflect lock and deadline state after each call.
- [ ] No raw tool name, result code or JSON appears on a player surface; the locked action is named in plain words and its code lives only in the details disclosure.
- [ ] The preview is a distinct, labelled stage with a no-change stamp, reached with the same bounded inputs as commit, and Escape returns focus to the form.
- [ ] A locked or unpublishable deadline states what the engine knows (phase, due day) and never a fabricated countdown.
- [ ] A test names the dry-run safety: a preview leaves the session state unchanged and the post-preview cards match the before state.

## Core dependencies (out of scope)

- The engine owns result codes, lock metadata and the three-strike rule; the UI displays them.
- Dry-run support and side-effect freedom are tool and dispatcher properties; the UI offers previews only where the engine says they are safe.
- Deadline state is engine state; the rail is a view of what the engine publishes.
