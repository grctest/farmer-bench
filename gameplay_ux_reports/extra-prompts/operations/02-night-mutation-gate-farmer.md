# Night mutation gate - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/operations/02-night-mutation-gate-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine enforces a real Night gate and keeps reads and dry runs working, but the dashboard only dims mutating buttons with a generic reason and explains a refusal after the fact; there is no Night desk, blocked-action sheet, batch preflight or morning receipt.

## What the prompt asks for

- A visible "Night" phase state before the player chooses anything, naming what is blocked and what still works.
- Observations, journal and status cards that stay available and current through Night.
- Dry-run previews at Night that show what an action would do without touching live state.
- An always-available exit to morning that settles the night.
- No shortcut, repeat-last, alias label or batch step that can mutate during Night.
- A Night desk banner, read-only cards, a preview button and a "Wake to morning" primary action.
- Lock chips on mutating verbs with a plain blocked-action explanation.
- A morning receipt naming what settled overnight and the first legal action.
- Refusals that leave state untouched, show "Nothing changed", and never fake success.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Night is a real, visible phase | partial | partial | partial | `clock.ts:41-47` defines Night as non-interactive; `farm-summary.tsx:20-26,46-60` styles it but shows no banner or explanation of what it means |
| Mutations blocked at Night | yes | yes | yes | `dispatcher.ts:1167-1184` rejects non-read tools outside interactive phases; phase filtering in `dispatcher.ts:523-540,1632-1650` |
| Reads stay live at Night | yes | yes | yes | read-only calls are exempt from the gate (`dispatcher.ts:1114,1170-1176`); `get_work_orders` and other `get_*` tools are `phase: '*'` (`observe.ts:446-452`) |
| Dry-run preview survives at Night | partial | partial | partial | `manager.preview` invokes the tool directly with `dry_run` and never checks the phase (`manager.ts:697-760`); the UI cannot open a preview from a disabled action (`GameScreen.tsx:429-440`) |
| Exit to morning always works | yes | yes | n/a | `end_phase`/`end_day` are exempt from the night gate (`dispatcher.ts:1170-1176`); "Finish phase" stays enabled (`GameScreen.tsx:804-813`) |
| Blocked reasons before trying | partial | partial | no | Disabled buttons carry `title="Not available in this phase"` (`action-catalog.ts:1239-1244`, `GameScreen.tsx:429-440`); no lock chip or blocked sheet |
| Plain refusal after trying | yes | yes | partial | `PHASE_NOT_ALLOWED` is classified "held" and gets `phaseLockLine` (`outcome-banner.tsx:20-28,111-125,218-220`); `language.ts:5-30` has no entry, so the sentence itself falls back to "Phase not allowed." |
| Batch preflight names blocked steps | no | no | no | The plan tray submits every staged call (`GameScreen.tsx:531-560`); only size is checked (`GameScreen.tsx:353-356`), not phase legality |
| Repeat-last obeys the gate | n/a | n/a | n/a | No repeat-last shortcut exists in the dashboard; the risk surface is the batch |
| Night receipt / morning receipt | no | no | no | `DayRecapDialog` fires on day change with generic deltas (`GameScreen.tsx:218-227`; `day-recap-dialog.tsx:33-52`); no settled-work grouping |
| Crew cards readable and locked | partial | partial | n/a | `WorkforcePanel` is always mounted (`GameScreen.tsx:943`) and its action buttons inherit the disabled tool state; there is no "resting / night duty / parked" summary |

Legend: yes = present and complete; partial = present but incomplete, generic, or only on another surface; no = absent.

## Gaps

- `src/_astro/src/islands/GameScreen.tsx` has no Night state at all: the same action tray, map and desks render at Night, with mutating buttons merely disabled instead of explained.
- `src/_astro/src/game/action-catalog.ts:1239-1244` collapses every phase-blocked action into "Not available in this phase"; the player cannot tell which phase blocks it or when it unlocks.
- `src/_astro/src/components/game/outcome-banner.tsx:111-125` explains the phase after a refusal, but only inside a dialog that a player cannot open for a disabled action; the only path to that copy is a batch submission.
- `src/_astro/src/game/language.ts` has no `PHASE_NOT_ALLOWED` text, so the banner's headline sentence reads "Phase not allowed." and only the appended lock line is specific.
- `src/_astro/src/components/game/plan-tray.tsx` has no per-step phase check, so a plan staged in the morning and run at Night sends every call and collects one refusal per step.
- No preview panel is reachable at Night: previews exist in the action dialog (`action-dialog.tsx:65,146`), which requires an enabled action to open.
- `src/_astro/src/components/game/day-recap-dialog.tsx` does not distinguish overnight settlement from ordinary day deltas, so the "morning receipt" has no home.
- The AI cockpit shows job logs (`AIScreen.tsx:160-180`) but no per-call "allowed at night / blocked at night" row with the engine code.

## Proposed UX

- **Night desk:** when `session.phase === 'night'`, replace the action tray with a calm banner - "Night - the farm is settling. You can read and preview; changes wait until morning." - plus read-only farm, queue and crew cards and a primary "Wake to morning".
- **Read-only cards:** keep numbers and drop edit verbs; each locked verb keeps its place in tab order with a lock chip that opens a blocked-action sheet.
- **Blocked-action sheet:** action name, the blocking phase, when it unlocks ("Changes reopen in the morning"), and the still-available alternatives (journal, work-order reads, preview).
- **Preview tomorrow:** a dashed-border dry-run panel stamped "Preview - nothing has changed", closable with Escape back to the identical Night desk.
- **Morning receipt:** after waking, a compact receipt grouped by crew and asset - what settled, what the night passes changed, and the first legal action - matching the Day Recap.
- **Batch preflight:** before sending, each staged step is checked against the phase; blocked steps are named in the composer and can be removed in one click.
- **Empty state:** "Nothing queued for tonight. Wake to morning when you are ready."
- **Refusal copy:** "Night is settling. That action is available in the morning." with a link to the phase explanation, plus "Nothing changed" when the card re-reads.
- Primary flow: notice Night -> read a card -> preview tomorrow -> inspect one blocked verb -> wake to morning -> read the receipt.

## Data and server needs

- Project `PHASE_WINDOWS[phase].interactive` and `maxRounds` into `SessionView` (or derive from `phase`) so the Night desk and lock chips do not hardcode phase names; the engine already owns them (`clock.ts:20-52,135-141`).
- Return the blocking phase and unlock phase on every `PHASE_NOT_ALLOWED` envelope (partly present at `dispatcher.ts:1172-1181`; the second gate at `dispatcher.ts:1215-1240` returns only a reason string).
- Type the advance result as a receipt: settled work-order ids, crew/machine hours, cash lines and tick range from the phase-resolution record.
- Extend `AdvanceRequestSchema` (`protocol.ts:556-565`) so "Wake to morning" can be an explicit `to: 'morning'`-style request rather than a bare `end_phase`.
- No new mutation authority: the UI must read the same gate the dispatcher enforces, never re-implement it.

## Accessibility

- Night is announced on entry ("Night phase begins") and conveyed by the text banner, not by dimming alone; the current gradient (`farm-summary.tsx:20-26`) is the only cue.
- Locked verbs stay in tab order, announce "blocked at night", and open the explanation on Enter.
- The preview panel is dismissible with Escape and returns focus to the verb that opened it.
- Reduced motion: day-to-night is a text and icon change, not a fade; the morning receipt appears without sliding.
- Sound is opt-in: a low three-note night cue and a brighter morning cue, never the only signal.

## Player mental model and learnability

- **Prerequisites:** a day has phases and some work settles overnight.
- **Likely misconception:** "Night is a menu I can keep working in" or "Night is a cutscene I must skip". The Night desk shows reads and previews working while mutations are locked, correcting both in place.
- **First success:** previewing one action at Night and seeing that nothing changed.
- **Teaching order:** notice Night -> read a card -> preview -> inspect one blocked verb -> wake to morning -> read the receipt.
- **Safe practice:** Practice mode; a preview is free, and a blocked attempt cannot spend anything.

## Usability risks

- **A mutation slips through a batch** - prevention: every batch step re-enters the same gate and preflight names blocked steps; recovery: the morning receipt reconciles what actually changed and the journal keeps the attempt.
- **A blocked action looks successful** - prevention: no success toast, and the card re-reads after a refusal; recovery: the journal entry says "blocked at night" with the action id.
- **Reads go stale at Night** - prevention: read cards refresh from the engine, not a cached pre-night copy; recovery: "Refresh" is always available.
- **Trust risk - the phase label disagrees with the gate** - prevention: banner and refusal name the same phase; recovery: a mismatch is reportable with tick and action id.

## Emotional experience and pacing

- **Before:** winding down - the day's noise drops away.
- **During:** calm and safe; reading and planning feel allowed, even encouraged.
- **After:** readiness - morning arrives with a plan already sketched.
- **Peak and ending:** the peak is the quiet preview of tomorrow; the ending is the morning receipt. Remove any feeling of being punished or trapped by the night.

## Juice and feedback moments

- **Night falls** (level 1): the tray settles to read-only and the banner appears; reduced motion: instant state change; sound: one low soft note, opt-in.
- **Preview at night** (level 1): the dashed preview frame draws once around the result; reduced motion: static frame; sound: none.
- **Morning unlock** (level 2): lock chips clear together and the primary action becomes the first legal verb; reduced motion: chips disappear in place; sound: a short rising cue, opt-in.

## Open questions

- Should the player be able to queue morning actions at night, or only preview them?
- How much of the night settlement should the receipt expose before it becomes noise?
- Should a blocked attempt count toward the failure lock, or should Night refusals be free?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A mutating action at Night is refused with a plain reason that names the blocking phase.
- [ ] Reads stay live and dry-run previews leave state unchanged during Night.
- [ ] Advancing out of Night works while the gate is active and settles the night.
- [ ] No shortcut, alias label or batch step mutates the farm during Night, and the batch preview says so first.

## Core dependencies (out of scope)

- The engine owns the Night phase window and the mutation gate at dispatch; the UI reflects the gate and never re-implements it.
- Dry runs are engine-supported previews; which tools accept them is a tool-registry fact the UI reads.
- The four-phase clock and its phase order are engine authority; the Night desk displays the current phase as published.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-03-observability-operations-spatial.md`.
- **Delivered since the report** (wave run, per the area plan): notices/domains/capacity/cash-flow/spatial projections, Farm Desk shell, Zone Board with quality, Work Orders desk with coverage receipt, Grid telemetry drawer, Day Clock/sleep dialog, Night desk, spatial evidence card.
- **Still open:**
  - `src/_astro/src/islands/GameScreen.tsx` has no Night state at all: the same action tray, map and desks render at Night, with mutating buttons merely disabled instead of explained.
  - `src/_astro/src/game/action-catalog.ts:1239-1244` collapses every phase-blocked action into "Not available in this phase"; the player cannot tell which phase blocks it or when it unlocks.
  - `src/_astro/src/components/game/outcome-banner.tsx:111-125` explains the phase after a refusal, but only inside a dialog that a player cannot open for a disabled action; the only path to that copy is a batch submission.
  - `src/_astro/src/game/language.ts` has no `PHASE_NOT_ALLOWED` text, so the banner's headline sentence reads "Phase not allowed." and only the appended lock line is specific.
  - `src/_astro/src/components/game/plan-tray.tsx` has no per-step phase check, so a plan staged in the morning and run at Night sends every call and collects one refusal per step.
  - No preview panel is reachable at Night: previews exist in the action dialog (`action-dialog.tsx:65,146`), which requires an enabled action to open.
  - `src/_astro/src/components/game/day-recap-dialog.tsx` does not distinguish overnight settlement from ordinary day deltas, so the "morning receipt" has no home.
  - The AI cockpit shows job logs (`AIScreen.tsx:160-180`) but no per-call "allowed at night / blocked at night" row with the engine code.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
