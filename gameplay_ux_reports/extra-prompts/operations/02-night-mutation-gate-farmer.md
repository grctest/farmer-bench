# Night mutation gate - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/operations/02-night-mutation-gate-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The engine's Night gate is real and the dashboard now names the phase in two places, publishes a plain-language `PHASE_NOT_ALLOWED` sentence, classifies the refusal as a held guard, and offers a working "Wake to morning" action. What is missing is the *desk* the prompt describes: no read-only card layer, no reachable night preview (locked chips are disabled, not explanatory), no per-step gate check in the batch preview, no blocked-action sheet, and no crew/asset-grouped morning receipt. Two things improved since the last audit and are worth recording: `game/language.ts` now carries its own `PHASE_NOT_ALLOWED` line rather than relying on a banner append, and `day-clock.tsx` publishes a Night boundary sentence. Neither changes the central gap — the gate is enforced but only thinly explained at the point of choice.

## What the prompt asks for

- The player sees "Night" before choosing anything, with what is blocked and what still works.
- Every observation, journal and status card stays available and current through the night.
- A dry run at night shows what an action would do without touching live state.
- Advancing to morning is always available and always settles the night.
- No shortcut, repeat-last button, alias label or batch step mutates the farm while Night is active.
- The Night desk replaces the action tray with a calm banner, read-only cards, "Preview tomorrow" and a primary "Wake to morning".
- Mutating verbs carry a lock chip that opens a plain reason, the blocking phase and what unlocks.
- A preview panel is stamped "Preview - nothing has changed" and closes back to the identical Night desk.
- Batch steps carry their own allowed/blocked chip before the send is enabled.
- A blocked-action sheet names the action, the phase that blocks it, when it unlocks, and the still-available alternatives.
- The morning receipt groups what settled overnight by crew and asset and names the first legal action.
- Refusals leave state untouched, show "Nothing changed", and never fake success.

## Current UX support

Legend: **yes** = present and complete for this mode; **partial** = present but generic, truncated or only on another surface; **no** = absent from the player-facing surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Night named before choosing | partial | partial | partial | `src/_astro/src/islands/GameScreen.tsx:900-908` writes "Night - the farm is settling"; `src/_astro/src/components/game/day-clock.tsx:35-41` publishes the boundary line; `src/_astro/src/components/ai/job-list.tsx:136` only links to a transcript |
| Reads stay live through Night | yes | yes | yes | Banner copy promises reads, previews and journal stay open (`GameScreen.tsx:906-908`); boards render from served context (`GameScreen.tsx:966-969`, `:1112-1116`); `ToolView.readOnly` is published (`src/_elysia/app/src/protocol.ts:1113-1116`) |
| Previews survive Night | partial | partial | no | Preview skips the phase gate (`src/_elysia/app/src/sessions/manager.ts:792-824`); a locked chore chip is disabled so its dialog cannot open (`action-dock.tsx:60-66`); "Preview plan" exists (`plan-tray.tsx:108-115`) |
| Exit to morning always works | yes | yes | n/a | Primary "Wake to morning" button enabled while Night is active (`GameScreen.tsx:932-939`); phases are a fixed four-step clock (`day-clock.tsx:10`) |
| No side doors (shortcut, alias, batch) | partial | partial | no | No repeat-last or alias-label control exists in the surveyed surfaces; the plan tray submits every staged call (`plan-tray.tsx:100-107`) and each is refused separately by the live validator (`manager.ts:421-475`) |
| Blocked reason before trying | partial | partial | no | Locked chips show the reason as a second line and a title (`action-dock.tsx:57-65`); banner chips say "unlocks after Night" only in a title (`GameScreen.tsx:920-926`) |
| Plain refusal, nothing changed | yes | yes | partial | `PHASE_NOT_ALLOWED` is a held code (`outcome-banner.tsx:32`), named "The guard held" (`:79`) with a phase-specific line (`:266-280`, `:518-519`); the sentence now lives in `game/language.ts:852-853` |
| Batch preflight names blocked steps | no | no | no | "Preview plan" calls `api.previewCalls` (`GameScreen.tsx:684-690`), which returns OK for a night-blocked call; no step carries an allowed/blocked chip (`plan-tray.tsx:52-98`) |
| Morning / boundary receipt | partial | partial | partial | `boundaryReceiptLines` counts settled postings, orders, cash and deadlines (`day-clock.tsx:85-120`) shown in the HUD (`GameScreen.tsx:810`); the Day Recap lists orders as a comma list (`day-recap-dialog.tsx:181-244`) |
| Crew readable at Night | partial | partial | n/a | `WorkforcePanel` stays mounted (`GameScreen.tsx:1112`) with its own empty state (`workforce-panel.tsx:86`), but no card says who rests, is on night duty, or which machines are parked |
| Empty Night state | no | no | no | The banner renders regardless of queue contents (`GameScreen.tsx:900-942`); the plan tray has its own generic empty line (`plan-tray.tsx:47-51`) |
| Locked verb opens an explanation | no | no | no | Locked chips are `disabled` (`action-dock.tsx:63`); the disclosure at `:312-328` only groups them under "what unlocks later" |
| Manual refresh during Night | no | no | no | No refresh control is offered on the Night desk; context updates on SSE or after a submitted turn |
| Night state announced in text | partial | partial | no | Banner and clock are text (`GameScreen.tsx:904`, `day-clock.tsx:36`); no `aria-live` announcement of phase entry was found on this path |

## Gaps

- `src/_astro/src/islands/GameScreen.tsx:900-942` *is* the entire Night desk: one banner, up to six locked chips and one button. The farm board, work-orders desk and action dock keep rendering unchanged around it, so "read-only cards with edit verbs removed" is not implemented.
- `src/_astro/src/components/game/action-dock.tsx:60-66` disables a locked chip. Entering it cannot open the action dialog, so a player cannot read the reason, blocking phase, unlock point or still-available alternatives at the point of choice. The `<details>` at `:312-328` groups locked chores but only repeats the second-line reason.
- `src/_astro/src/islands/GameScreen.tsx:684-690` previews a plan via `api.previewCalls`, but `src/_elysia/app/src/sessions/manager.ts:792-824` checks only `acceptsDryRun`; it never consults the phase gate. A batch that Night will refuse previews as OK — a false reassurance exactly where the prompt demands a warning.
- `src/_astro/src/components/game/plan-tray.tsx:100-107` leaves "Run plan" enabled for any non-empty plan; there is no per-step allowed/blocked chip and no blocked-step naming.
- `src/_elysia/app/src/protocol.ts:1108-1120` `ToolView` carries `phase`, `readOnly`, `acceptsDryRun`, `available` and `prerequisite`, but no structured `blockedPhase`/`unlocksAt`. Chip explanations are therefore title strings, not data.
- `src/_astro/src/components/game/day-recap-dialog.tsx:181-244` reports settled work in engine order, with completed orders as a comma list of operation/id/acres (`:184-193`); it does not group by crew or asset and does not name the first legal morning action.
- `src/_astro/src/components/game/workforce-panel.tsx:47-86` has no night-duty, resting or parked-machine summary, so the crew card cannot answer what Night means for people.
- No "Nothing queued for tonight" state exists; the banner at `GameScreen.tsx:900-942` renders even with an empty plan.
- `src/_astro/src/components/ai/job-list.tsx:136` offers only a transcript link; no call row carries "allowed at night" or "blocked at night" with the gate code.

## Proposed UX

- **Night desk (Guided Farm, replaces the action tray while the phase is Night):** a calm card with the written phase name and the sentence "Night - the farm is settling. You can read and preview; changes wait until morning." Two verbs only: "Preview tomorrow" and primary "Wake to morning". Reuse the existing `Card`, `Badge` and `Button` building blocks; add no new desk.
- **Read-only cards:** farm summary, work orders and crew keep their numbers but drop edit verbs. Each locked verb becomes an *enabled* button with a lock chip, not a disabled stub. This reuses the `ActionChip` two-line shape (`action-dock.tsx:49-95`) but changes its disabled behaviour at Night.
- **Blocked-action sheet:** Enter on a locked verb opens a small dismissible sheet — action name in words, "Blocked in Night", "Changes reopen in the morning", and the still-available alternatives ("Read the journal", "Preview this action", "Open the work order"). Close returns focus to the chip.
- **Preview panel:** dashed frame, sticky header "Preview - nothing has changed · affects [field in words]", with a close that returns to the identical Night desk. It must be reachable from the blocked sheet so a disabled chip no longer hides the dry run. The numbers come from the existing preview response; no invented price.
- **Batch preflight:** each staged step receives an "allowed at night / blocked at night" chip before send. "Run plan" is disabled while any step is blocked, and the blocked step is named with a "Remove step" action. Reuse the plan queue, not a new composer.
- **Morning receipt:** after Wake, a compact receipt grouped by crew and asset — "Settled: 2 orders · 1 wage line · net $420" — plus "First legal action: [verb in words]" and a link into Records for the full Day Recap.
- **Crew card at Night:** "Resting: 3 · Night duty: 1 · Machines parked: 2", or "Quiet night - no crew work" when there is none.
- **Empty state:** "Nothing queued for tonight. Wake to morning when you are ready."
- **Manual:** mutating tool forms disable their submit fields with a short inline reason; read and preview forms stay enabled; the reason names the phase, never a code.
- **AI cockpit:** each call row carries a sober "allowed at night / blocked at night" chip with the plain-language reason; no animation, no celebration. Autonomy label stays as published; the log is an evidence surface at juice level 0-1.
- **Primary flow:** notice Night → read a card → preview → inspect one blocked verb → wake → read the receipt → act on the queued intent.

## Data and server needs

- Extend `ToolView` (`src/_elysia/app/src/protocol.ts:1108-1120`) with a structured `blockedPhase` and `unlocksAt` projected from the gate, so chip reasons are data rather than a `title` string.
- Make `manager.preview` (`src/_elysia/app/src/sessions/manager.ts:792-824`) either apply the same phase gate as the live validator (`:421-475`) or return a `wouldBlock` flag per call, so batch preflight can warn truthfully. This is a server projection change, not a UI re-check of the gate.
- Group `NightCloseView` settled work (`protocol.ts:4278-4328`, which now includes `cancelledWorkOrders` and `pausedWorkOrders`) by crew and machine, or publish a per-asset roll-up beside it; today the receipt only has operation, id and acres.
- Add a `nightDuty`/`resting`/`parked` projection if `WorkforcePanel` data does not already carry it; a quiet night must be distinguishable from an unpublished one.
- Carry phase and gate outcome on AI call rows; `job-list.tsx:136` currently only links to the transcript.
- Expose a manual refresh on the session context; the SSE pipeline already exists, but the Night desk has no way to request a re-read.
- Keep `redactSeeds` unchanged. No seed-bearing data is needed for any of these surfaces.

## Accessibility

- Night is announced on entry ("Night phase begins") via a polite live region and conveyed by banner text, never by dimming alone; the current banner is already text (`GameScreen.tsx:904`).
- Locked verbs keep their tab order, announce "Plant corn, blocked at night" matching the visible lock chip, and open the explanation on Enter.
- The preview panel and blocked-action sheet are dismissible with Escape and return focus to the verb that opened them; use the existing focus-trap hook rather than a new pattern.
- Reduced motion: day-to-night is a text and icon swap, not a fade; the morning receipt appears without sliding. Existing motion utilities are suppressed under reduced motion.
- Sound is opt-in: one low night note and a brighter morning cue, never the only signal.
- Tabular figures for any receipt numbers; units always shown. At 360 px the Night desk is one column, the blocked sheet scrolls internally and no control overflows horizontally; locked verbs keep 44 px targets. Axe clean (no serious/critical) with the sheet open.

## Player mental model and learnability

- **Prerequisites:** the student knows a day has phases, that some work settles overnight, and that morning follows night.
- **Likely misconception:** "Night is a menu I can keep working in", or "Night is a cutscene I must skip". The Night desk shows reads and previews working while mutations are locked, correcting both in place.
- **First success:** previewing one action at Night and seeing that nothing changed.
- **Teaching order:** notice the banner → read a card → preview → inspect one blocked verb → wake → read the receipt.
- **Safe practice:** Practice mode; a preview is free and a blocked attempt cannot spend anything. New players see only the banner and Wake; "Preview tomorrow" appears after the first daylight dry run.

## Usability risks

- **A mutation slips through a batch** - prevention: every step carries its night chip and Run is blocked while any step is blocked; recovery: the morning receipt reconciles what actually changed and the journal keeps the attempt.
- **A blocked action looks successful** - prevention: no success toast, the card re-reads after a refusal, and `PHASE_NOT_ALLOWED` keeps its held classification; recovery: the journal names the blocking phase and the action in words.
- **Reads go stale at Night** - prevention: cards re-read from the engine on events and a manual Refresh control is available; recovery: an unreadable item says "not available" rather than showing a pre-night number.
- **Trust risk - the phase label disagrees with the gate** - prevention: the banner, chip, refusal and preview all read the same published phase; recovery: a mismatch is reportable with the tick and action in words.
- **Disabled-option risk - locked verbs can't explain themselves** - prevention: locked verbs stay focusable and open the blocked sheet; recovery: sheet always lists an available alternative and returns focus.
- **The preview panel looks committed** - prevention: the dashed frame and no-change stamp stay visible at every scroll position; recovery: closing returns to the identical desk and the morning receipt proves nothing moved.

## Emotional experience and pacing

- **Before:** winding down — the day's noise drops away.
- **During:** calm and safe; reading and planning feel allowed, even encouraged.
- **After:** readiness — morning arrives with a plan already sketched.
- **Peak and ending:** the peak is the quiet preview of tomorrow; the ending is the morning receipt. Remove any feeling of being punished or trapped by night.

## Juice and feedback moments

- **Night falls** (level 1): the tray folds to the Night desk and the banner settles in; reduced motion: instant text change; sound: one low soft note, opt-in.
- **Preview at night** (level 1): the dashed frame draws once around the result; reduced motion: static frame; sound: none. Decision surfaces stay at level 1.
- **Morning unlock** (level 2, Guided Farm milestone): lock chips clear together and the primary action becomes the first legal verb; reduced motion: chips disappear in place; sound: a short rising cue, opt-in. Manual uses level 0-1 for the same event; the AI cockpit stays at 0-1 with a status chip only.

## Open questions

- Should the player be able to queue morning actions at Night, or only preview them?
- How much of the night settlement should the receipt expose before it becomes noise — net and order count, or per-asset lines?
- Should a blocked attempt count toward the three-strike lock, or should Night refusals be free?
- Does a manual Refresh at Night risk showing a half-settled state, and if so should it be suppressed until the Night close publishes?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A mutating action at Night is refused with a plain reason that names the blocking phase.
- [ ] Reads stay live and dry-run previews leave state unchanged during Night.
- [ ] Advancing out of Night works while the gate is active and settles the night.
- [ ] No shortcut, alias label or batch step mutates the farm during Night, and the batch preview says so first.
- [ ] The preview names the action, the target and "would change: nothing" before it runs.
- [ ] A refused mutation shows a "nothing changed" receipt and re-reads the card, never a success toast.
- [ ] The batch send is blocked while any step is night-blocked, and the blocked step is named.
- [ ] Every number is bounded, unit-labelled and defaulted where safe; estimates are labelled and missing is not zero.
- [ ] At 360 px the Night desk and blocked-action sheet have no horizontal overflow and locked verbs keep 44 px targets.
- [ ] Axe reports no serious or critical violations with the blocked-action sheet open; locked verbs' names match their visible chips.
- [ ] A regression test fails if the batch preview returns OK for a step the live gate refuses.

## Core dependencies (out of scope)

- The engine owns the Night phase window, the four-phase clock and the mutation gate at dispatch; the UI reflects the gate and never re-implements it.
- Dry runs are engine-supported previews; which tools accept them is a tool-registry fact the UI reads from the published `acceptsDryRun` flag.
- Grouping settled night work by crew and machine, and a per-phase slot/crew projection, depend on the engine publishing that attribution.
- Whether Night refusals count toward the strike lock is engine policy; the UI can only display the outcome it receives.
