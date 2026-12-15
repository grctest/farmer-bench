# Locks, deadlines and dry run - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/operations/10-locks-deadlines-dryrun-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the action dialog already runs an engine dry run on Review and shows the state hash, and the nearest deadline and the guard locks are published, but there is no deadline rail, no lock banner on the action surface and no explicit Preview/Commit choice.

## What the prompt asks for

- Visible guardrails: active locks and upcoming deadlines are on screen before the player acts.
- Honest lock metadata: a locked action names the phase that unlocks it, not just "locked".
- Preview first: any previewable action offers a dry run that leaves live state untouched.
- Faithful preview: the preview shows the same result, cost and warnings as the real action.
- Clear boundaries: only genuinely safe tools offer preview; the rest say why not.
- A Desk rail with deadline chips and a lock banner, a Preview button in every action dialog, and a preview panel with a no-change stamp.
- A three-strike counter on the action's own card.
- Post-preview state visibly unchanged; previews still usable while locked.
- Learning: check the clock and try a preview before committing.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Deadline visible before acting | partial | partial | no | Nearest-deadline badge only, `GameScreen.tsx:861-885`; finance rows in `finance-plan.ts:960-1010` |
| Deadline detail and consequence | no | no | no | The chip is a `Badge`, not a control; only kind and days are read, `deadline-pin.ts:27-49` |
| Deadline rail sorted by urgency | no | no | no | Only the nearest pin plus "+N urgent", `GameScreen.tsx:872-884` |
| Lock visible before acting | partial | partial | partial | Night card badges, `GameScreen.tsx:894-925`; strike meter in `integrity-desk.tsx:235-275` |
| Honest lock metadata | yes | yes | partial | `clearingPhase` from `guardStateView`, `observation.ts:4421-4446`; `lockedUntilPhase` in `outcome-banner.tsx:258-280` |
| Three-strike counter on the action card | no | no | no | Only the integrity desk lists locks, `integrity-desk.tsx:235-275` |
| Preview stage in every dialog | yes | yes | partial | The Review stage auto-previews, `action-dialog.tsx:421-539` |
| Explicit Preview versus Commit | partial | partial | no | One "Review" step then "Do it", `action-dialog.tsx:430-438` |
| Faithful dry run | yes | yes | partial | Engine clones state and runs the real tool, `dry-run.ts:27-58` |
| No-change stamp and frame | partial | partial | no | Text "Nothing has changed yet" plus a hash line, `action-dialog.tsx:481-501`; no distinct frame or stamp |
| Preview unavailable reason | partial | partial | no | `acceptsDryRun === false` message, `action-dialog.tsx:467-472` |
| Preview while locked | partial | partial | no | Nothing marks the lock in the dialog; the lock is checked at dispatch, `dispatcher.ts:1690-1703` |
| Post-preview state visibly unchanged | partial | partial | no | Hash before = after is shown, `action-dialog.tsx:488-501`; the farm cards are behind the modal |
| Dry-run toggle in the tool form | no | partial | no | No toggle; preview is automatic on Review |

Legend: yes = the surface exists and reads engine values; partial = the surface exists but omits a required fact or control; no = nothing player-facing exists.

## Gaps

- **The deadline is a pin, not a rail.** The HUD shows one `Badge` with a kind and days, or "date not published" (`GameScreen.tsx:861-885`); it cannot be opened, and the other urgent deadlines are only a count.
- **Consequence is never shown.** `DeadlineObservation` carries `dueDay`, `amountCents`, `severity`, `affectedIds` and `enablingTool` (`observe.ts:2090-2111`), but the pin reads only kind, days and tool (`deadline-pin.ts:27-49`).
- **The lock lives away from the action.** The three-strike lock appears in the integrity desk and as a night-phase card (`GameScreen.tsx:894-925`, `integrity-desk.tsx:235-275`), never on the button or card that would be locked.
- **No strike dots.** The dispatcher counts identical failures and locks at three (`dispatcher.ts:1690-1703`), and the guard view publishes failures and the clearing phase (`observation.ts:4421-4446`), but the action surface shows none of it.
- **Preview is implicit.** "Review" both moves to a summary and fires the dry run; there is no choice between Preview and Commit, and no preview at all when the tool declines a dry run (`action-dialog.tsx:430-438`).
- **The preview lacks a stamp and a deal.** It is a list of outcome banners with a hash line; there is no dashed frame, no "Preview - nothing has changed" seal, and the commit button does not repeat the key number (`action-dialog.tsx:421-539`, `:432`).
- **The unchanged farm is hidden.** The no-change claim rests on a hash line while the modal covers the cards it claims are unchanged.
- **A locked action gives no route.** The dialog does not say the call is locked, what still works (reads, previews), or when it clears.

## Proposed UX

- **Desk rail.** A wrapping row of deadline chips sorted by urgency, each a button: "Harvest window · 6 days left", "Insurance premium · 2 days left · 1,240 c". Late ones read "3 days late". Opening a chip shows what is due, the due day, the amount, the affected records and the enabling action.
- **Lock banner.** When a call is locked: "Spraying is locked until Evening after 3 identical failures. You can still read, plan and preview." A link opens the integrity meter.
- **Action card.** Three strike dots with the text "2 of 3 attempts" and, when locked, a badge "Locked · clears in Evening".
- **Action dialog.** Two peer buttons, "Preview" and "Commit", sharing one form and one validation. Commit is disabled only with a visible reason.
- **Preview panel.** A distinct dashed frame with the stamp "Preview - nothing has changed", then the would-be result, cost, affected entities and warnings. A "View the farm behind" toggle collapses the preview to show the unchanged cards, then restores it.
- **Commit agreement.** The commit button repeats the preview's key number: "Do it - 1,200 c, 2 fields". If the preview was not run, the button warns "Not previewed".
- **Unpreviewable action.** "This action can't be previewed because it depends on a hidden draw. Commit remains available." with the commit button carrying a warning tone.
- **Locked attempt.** The refusal keeps the dialog open: "Locked until Evening. Attempts used: 3." and the preview button still works.
- **Receipt.** Commit ends in the dialog with the result, cost, affected entities and the strike state, plus "Do another" and "Done".

## Data and server needs

- `context.deadlines` already carries `id`, `kind`, `dueYearIndex`, `dueDay`, `daysUntil`, `amountCents`, `enablingTool`, `severity`, `affectedIds` and late-planting tiers (`observe.ts:2090-2111`); the rail can be built from it without new engine work.
- `context.guards.locks` already carries `tool`, `failures`, `locked` and `clearingPhase` (`protocol.ts:4170-4180`, `observation.ts:4421-4446`); add the lock to each `GameActionView` so the card and dialog can read it without cross-referencing.
- Publish the three-strike limit and the per-key failure count as bounded fields rather than inferring "3" in the UI.
- Preview results already carry `stateChanged`, `changedSections`, `previewDigest` and `stateHashBefore` (`action-dialog.tsx:481-500`); add a plain cost and affected-entity summary so the commit button can repeat it.
- Keep `acceptsDryRun` as the single boundary (`protocol.ts:135-136`); the UI must not offer a preview the engine refuses.
- Redact raw tool names and args from the player surface; the lock view may keep the tool name only in a details disclosure.

## Accessibility

- Locks and deadlines are icon plus text plus a date; colour is never the only carrier.
- The preview panel is announced as "Preview, no changes applied" with `aria-live`, and Escape closes it and returns focus to the first form field.
- Strike dots have a text equivalent ("2 of 3 attempts") at every width.
- Countdowns use tabular figures with units and never a fabricated zero.
- Reduced motion: the preview appears without a zoom and the lock banner does not shake.
- Sound is opt-in: a soft lock click and a gentle preview whoosh.
- Keyboard: Escape closes the preview, the lock banner is reachable and readable, and Preview and Commit are one Tab apart with Enter to activate.
- At 360 px the deadline chips wrap as one row and the preview result/cost list stacks with no horizontal overflow; every chip and button is a 44 px target.

## Player mental model and learnability

- **Prerequisites:** the student knows actions can fail and some work is due by a day.
- **Likely misconception:** "A lock means I can't do anything" or "Preview is the same as doing it." The banner lists what still works and the stamp is explicit.
- **First success:** previewing an action, seeing the result, and confirming nothing changed.
- **Teaching order:** deadline chip -> preview -> commit -> failure -> strike dots -> lock banner -> unlock.
- **Safe practice:** Practice mode; previews are free and locks expire with the phase.

## Usability risks

- **A lock hides what still works** - prevention: the banner lists reads and previews as available; recovery: the locked action links to alternatives.
- **A preview secretly mutates state** - prevention: the engine dry run clones state (`dry-run.ts:27-58`) and the panel shows the before/after hash; recovery: a session diff is available from the receipt.
- **The lock has no unlocking time** - prevention: the clearing phase is always displayed; recovery: "until the next phase" with the phase name when the engine omits it.
- **Trust risk - the preview disagrees with the commit** - prevention: both use the same input snapshot and the preview is labelled as the engine's dry run; recovery: "Report a mismatch" keeps the inputs and the result.
- **Preview is disabled with no visible reason** - prevention: the button carries "can't preview - [reason]" and commit stays available with a warning; recovery: the reason links to the dependency it names.
- **A missing days-remaining reads as due today** - prevention: an unpublished countdown shows "due day 40" without a fake number; recovery: the deadline detail states what the engine knows.

## Emotional experience and pacing

- **Before:** attentiveness - the desk is asking for care and the clock is readable.
- **During:** safety while previewing; mild friction at a lock, never punishment.
- **After:** confidence on commit; patience on a lock with a clear reason.
- **Peak and ending:** the peak is a preview that prevents a mistake; the ending is a cleared deadline rail. Remove shame from the lock experience.

## Juice and feedback moments

- **Preview opens** (level 1): the dashed frame draws around the would-be result and the stamp lands; reduced motion: static frame; sound: a soft page turn, opt-in.
- **Lock engages** (level 1): the strike dots fill and the banner appears; reduced motion: static dots and banner; sound: one low click, opt-in.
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
