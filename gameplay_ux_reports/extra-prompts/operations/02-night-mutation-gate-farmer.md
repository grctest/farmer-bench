# Night mutation gate - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/operations/02-night-mutation-gate-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine enforces a real Night gate and the dashboard shows a Night banner with locked-verb chips, a Wake to morning action and a plain phase-lock refusal; but there is no Night desk of read-only cards, previews are unreachable from Guided Farm's locked verbs, a blocked verb cannot be opened for its explanation, the batch preview does not check the gate, and the morning receipt does not group settled crew work.

## What the prompt asks for

- The player sees "Night" before choosing anything, with what is blocked and what still works.
- Every observation, journal and status card stays available and current through Night.
- A dry run at Night shows what an action would do without touching live state.
- Advancing to morning is always available and always settles the night.
- No shortcut, repeat-last button, alias label or batch step can mutate during Night.
- The Night desk replaces the action tray: a calm banner, read-only cards, "Preview tomorrow" and a primary "Wake to morning".
- Mutating verbs carry a lock chip that opens a plain reason, the blocking phase and what unlocks.
- A morning receipt names what settled overnight, what night passes changed, and the first legal action.
- Batch steps carry their own allowed/blocked chip before the send is enabled.
- Refusals leave state untouched, show "Nothing changed", and never fake success.
- A preview panel is stamped "Preview - nothing has changed" and closes back to the identical Night desk.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Night named before choosing | yes | partial | partial | `GameScreen.tsx:897-941` shows the Night banner and what stays open; `PlayScreen.tsx:449-455` names the phase in the header but tool rows only say "unavailable" (`PlayScreen.tsx:754-780`); the run transcript carries phase per entry (`protocol.ts:570-580`) with no gate summary |
| Reads survive Night | yes | yes | yes | The dispatcher exempts read-only calls from the Night gate (`dispatcher.ts:1196,1246-1250`); `get_*` tools declare `phase: '*'`; desks read the served context, refreshed on SSE events (`GameScreen.tsx:250-254`) |
| Previews survive Night | partial | partial | no | `manager.preview` never checks the phase (`manager.ts:793-870`) and only requires `acceptsDryRun` (`manager.ts:816-825`, `registry.ts:234-252`); in Guided Farm a locked chip is disabled so the dialog cannot open (`action-dock.tsx:60-70`); Manual has "Preview effect" (`PlayScreen.tsx:816-830`) |
| Exit to morning always works | yes | yes | n/a | `end_phase`/`end_day` are exempt from the gate (`dispatcher.ts:1249-1252`); "Wake to morning" is enabled (`GameScreen.tsx:928-938`); the sleep dialog says Night is not interactive (`day-clock.tsx:164-167`) |
| No side doors (shortcut, alias, batch) | partial | partial | no | No repeat-last or alias-label control exists anywhere in the game surfaces; the Plan tray submits every staged call (`plan-tray.tsx:98-122`, `GameScreen.tsx:647-660`) and the engine rejects each blocked call separately (`dispatcher.ts:1240-1262`) |
| Blocked reason before trying | partial | partial | no | A locked chip shows the reason as its second line (`action-dock.tsx:56-58`) and a hover title (`action-dock.tsx:64`); the Night banner's chips say "unlocks after Night" only in a title (`GameScreen.tsx:903-927`); no blocked-action sheet opens on Enter |
| Plain refusal, nothing changed | yes | yes | partial | `PHASE_NOT_ALLOWED` is classified held (`outcome-banner.tsx:31`) and gets `phaseLockLine` ("Night is closed for changes. Changes reopen in the morning.") (`outcome-banner.tsx:268-286,517-519`); `language.ts` has no `PHASE_NOT_ALLOWED` sentence of its own |
| Batch preflight names blocked steps | no | no | no | The Plan tray's "Preview plan" calls `previewPlan` (`GameScreen.tsx:676-690`), which returns OK for night-blocked calls because preview skips the gate - a false reassurance rather than a warning |
| Morning receipt | partial | no | partial | `boundaryReceiptLines` counts settled postings, completed/failed orders, cash, alerts and deadlines (`day-clock.tsx:84-120`, `farm-summary.tsx:381-392`); the Night close section in the recap is ordered and detailed (`day-recap-dialog.tsx:141-246`) |
| Crew readable and locked at Night | partial | partial | n/a | `WorkforcePanel` stays mounted (`GameScreen.tsx:1114`) and inherits disabled tools, but no card says who rests, who is on night duty or which machines are parked |
| Empty Night state | no | no | no | No "Nothing queued for tonight" state exists; the banner renders even with an empty queue |

Legend: yes = present and complete; partial = present but incomplete, generic, or only on another surface; no = absent.

## Gaps

- `src/_astro/src/islands/GameScreen.tsx:897-941` is the whole Night desk: a banner, up to six locked chips and a Wake button. The farm board, action dock and desks keep rendering unchanged around it.
- `src/_astro/src/components/game/action-dock.tsx:60-70` disables a locked chore chip, so the player cannot open its dialog to read the reason or preview it; the only explanation is the truncated second line.
- `src/_astro/src/islands/GameScreen.tsx:676-690` previews a plan through `api.previewCalls`, but `manager.preview` (`manager.ts:793-870`) does not apply the phase gate, so a batch that Night will refuse previews as OK.
- `src/_astro/src/components/game/plan-tray.tsx:98-122` has no per-step allowed/blocked chip and its Run plan button stays enabled while any step is night-blocked.
- `src/_astro/src/game/language.ts` has no Night or `PHASE_NOT_ALLOWED` line, so the refusal headline falls back to generic text; the specific sentence is appended by `outcome-banner.tsx:268-286`.
- `src/_astro/src/components/game/day-recap-dialog.tsx:141-246` groups by the fixed Night-close order (delegation, performance, finance, payroll) but not by crew or asset, and it shows the day's settled orders only as a comma list.
- `src/_astro/src/components/game/farm-summary.tsx:381-392` returns the same receipt for a quiet night and a busy one - there is no "Quiet night - no crew work".
- No "Refresh" control is offered while at Night; the context refreshes only on SSE events or after a submitted turn (`GameScreen.tsx:250-254`).
- `src/_astro/src/components/game/workforce-panel.tsx` has no night-duty/rest/parked summary, so the crew cards cannot answer what Night means for people.
- `src/_astro/src/islands/AIScreen.tsx` and `components/ai/job-list.tsx:62-100` show jobs and links to transcripts, but no call row carries "allowed at night" or "blocked at night" with the engine code.

## Proposed UX

- **Night desk:** when the phase is Night, the action tray collapses into a calm card - banner "Night - the farm is settling. You can read and preview; changes wait until morning.", the phase name written out, and two verbs: "Preview tomorrow" and primary "Wake to morning".
- **Read-only cards:** farm summary, work-order and crew cards keep their numbers and lose their edit verbs; each locked verb becomes a button with a lock chip, not a disabled stub.
- **Blocked-action sheet:** Enter on a locked verb opens a small sheet - action name, "Blocked in Night", "Changes reopen in the morning", the still-available alternatives (read the journal, preview this action, open the work order) and a Close that returns focus to the chip.
- **Preview panel:** dashed frame, header "Preview - nothing has changed · cost 1 round · affects field F-001", and a close that returns to the identical Night desk. It is reachable from the blocked sheet so the disabled chip no longer hides it.
- **Batch preflight:** each staged step gets an "allowed at night / blocked at night" chip; Run plan is disabled while any step is blocked, and the blocked step is named with a remove action.
- **Morning receipt:** after Wake, a compact receipt grouped by crew and asset - "Settled: 2 orders (crew 2, combine 1), 1 wage line, $420 net" - the first legal action, and a link to the Day Recap.
- **Crew card at Night:** "Resting: 3 · Night duty: 1 · Machines parked: 2" or "Quiet night - no crew work".
- **Empty state:** "Nothing queued for tonight. Wake to morning when you are ready."
- **Primary flow:** notice Night → read a card → inspect one blocked verb → preview tomorrow → wake to morning → read the receipt → act on the queued intent.
- **New-player default:** banner and Wake only; the preview button appears after the first daylight dry run.

## Data and server needs

- `ToolView` already carries `phase` and `available` (`protocol.ts:1037-1049`); project a `blockedPhase`/`unlocksAt` per action so the chip reasons are structured rather than a title string.
- Make `manager.preview` (`manager.ts:793-870`) apply the same phase gate as the dispatcher, or return a `wouldBlock` flag per call so batch preflight can warn.
- Group `NightCloseView` (`protocol.ts:3802-3847`) settled work by crew and machine, or publish a per-asset roll-up beside it.
- Add a `nightDuty`/`resting` projection for the crew card if `WorkforcePanel` data does not already carry it.
- Carry phase and gate outcome on AI call rows (`TranscriptEntryView`, `protocol.ts:570-580`).
- Expose a manual refresh on the session context; the SSE pipeline already exists.
- No seed-bearing data is needed; keep `redactSeeds` unchanged.

## Accessibility

- Night is announced on entry ("Night phase begins") and conveyed by the banner text, never by dimming alone (`GameScreen.tsx:897-941` is text already).
- Locked verbs keep their tab order, announce "blocked at night", and open the explanation on Enter; the sheet returns focus to the chip.
- The preview panel is dismissible with Escape and returns focus to the verb that opened it.
- Reduced motion: the day-to-night change is a text and icon swap, not a fade; `fb-rise`/`fb-stamp` are suppressed by `global.css:263-269`.
- Sound is opt-in: a low three-note night cue and a brighter morning cue, never the only signal.
- At 360 px the Night desk is one column, the blocked sheet scrolls internally, the batch tray has no horizontal overflow, and locked verbs keep 44 px targets.

## Player mental model and learnability

- **Prerequisites:** a day has phases, some work settles overnight, and morning follows night.
- **Likely misconception:** "Night is a menu I can keep working in" or "Night is a cutscene I must skip." The Night desk shows reads and previews working while mutations are locked, correcting both in place.
- **First success:** previewing one action at Night and seeing that nothing changed.
- **Teaching order:** notice Night → read a card → preview → inspect one blocked verb → wake to morning → read the receipt.
- **Safe practice:** Practice mode; a preview is free, and a blocked attempt cannot spend anything.

## Usability risks

- **A mutation slips through a batch** - prevention: every batch step carries its night chip and Run is blocked while any step is blocked; recovery: the morning receipt reconciles what actually changed and the journal keeps the attempt.
- **A blocked action looks successful** - prevention: no success toast, the card re-reads after a refusal, and `PHASE_NOT_ALLOWED` renders as "The guard held"; recovery: the journal entry names the phase and action.
- **Reads go stale at Night** - prevention: cards refresh from the engine on events and a Refresh control is always available; recovery: "not available" is shown instead of a stale number.
- **Trust risk - the banner says blocked but the batch runs** - prevention: the banner and the preflight read the same gate; recovery: a mismatch is reportable with the tick and action id.
- **The preview panel looks committed** - prevention: the dashed frame and no-change stamp stay visible while scrolling; recovery: closing returns to the identical Night desk and the morning receipt proves nothing moved.

## Emotional experience and pacing

- **Before:** winding down - the day's noise should drop away.
- **During:** calm and safe; reading and planning feel allowed, even encouraged.
- **After:** readiness - morning arrives with a plan already sketched.
- **Peak and ending:** the peak is the quiet preview of tomorrow; the ending is the morning receipt. Remove any feeling of being punished or trapped by Night.

## Juice and feedback moments

- **Night falls** (level 1): the tray folds to the Night desk and the banner settles in; reduced motion: instant state change; sound: one low soft note, opt-in.
- **Preview at night** (level 1): the dashed frame draws once around the result; reduced motion: static frame; sound: none.
- **Morning unlock** (level 2): the lock chips clear together and the primary action becomes the first legal verb; reduced motion: chips disappear in place; sound: a short rising cue, opt-in.

## Open questions

- Should the player be able to queue morning actions at Night, or only preview them?
- How much of the night settlement should the receipt expose before it becomes noise?
- Should a blocked attempt count toward the three-strike lock, or should Night refusals be free?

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
- [ ] At 360 px the Night desk and blocked-action sheet have no horizontal overflow and locked verbs keep 44 px targets.
- [ ] Axe reports no serious or critical violations with the blocked-action sheet open; locked verbs' names match their visible chips.

## Core dependencies (out of scope)

- The engine owns the Night phase window and the mutation gate at dispatch (`dispatcher.ts:1240-1262`); the UI reflects the gate and never re-implements it.
- Dry runs are engine-supported previews; which tools accept them is a tool-registry fact the UI reads (`registry.ts:234-252`).
- The four-phase clock and its phase order are engine authority; the Night desk displays the current phase as published.
- Grouping settled night work by crew and asset depends on the engine publishing that attribution.
