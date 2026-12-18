# Smoke, lightning and the work window - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/18-smoke-lightning-work-window-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Weather strip already does two of the prompt's core jobs in miniature: it decodes work-window codes into cause words (`src/_astro/src/components/game/weather-strip.tsx:25-41`) and renders per-task chips for spray, harvest and outdoor with an honest "Today only — the engine publishes no future-day verdict" (`:154-169`), plus a smoke-index chip and a lightning-window chip (`:148-151`). The notable new finding is structural: `weather.today` is an opaque pass-through on the server (`src/_elysia/app/src/sessions/observation.ts:5814-5817`; `src/_elysia/app/src/protocol.ts:3709-3712`), and the component named `WorkWindowStrip` is a *different* concept — a crop-year phenology band (`src/_astro/src/components/game/work-window-strip.tsx:15-70`, mounted at `src/_astro/src/components/game/perennial-desk.tsx:480`). There is no consolidated Open/Restricted/Closed verdict, no cause rows with thresholds or uncertainty, no window-aware plan queue, no reschedule settlement and no season hours ledger. `SMOKE_RESTRICTED`'s plain-language code is even about burning, not spray (`src/_astro/src/game/language.ts:918-919`), which conflicts with the prompt's hazard model.

## What the prompt asks for

- One consolidated verdict per day — Open, Restricted or Closed — with smoke and lightning named as separate causes.
- Allowed tasks listed plainly: what spray, harvest and outdoor crew work can happen today.
- Real gates: smoke blocks spray and outdoor work; lightning closes harvest and crew safety.
- Night advance updating tomorrow's window and its alerts so restrictions track the season.
- Blocked work orders reschedulable and settling when the window reopens.
- Crew safety as a first-class consequence, not a footnote to crop loss.
- A season hours ledger of open, restricted and closed hours with what they cost.
- A Morning Window card with verdict pill, two cause rows, task chips, alert inbox and plan queue with blocked chips and reasons.
- Queue > Add with job/field/crew pickers grouping available, busy and off-shift with reasons, and a read-only chosen window.
- In-dialog dispatch receipt naming the window used, hours consumed and any block with its cause; blocked orders keep their queue line.
- Warnings for a window about to close, lightning rising during harvest and smoke crossing the restriction index overnight; tomorrow's verdict shown as an estimate with uncertainty.
- Empty and "Window unavailable" states, keyboard path with cause states in the verdict's accessible name, 360 px and 44 px targets.

## Current UX support

Legend: yes = a dedicated, labelled player-facing surface; partial = the value is reachable through a chip, paused row or generic queue; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| One consolidated day verdict | no | no | no | `weather-strip.tsx:154-169` gives three per-task chips, not one pill; `play/weather-card.tsx:137-155` raw statuses. |
| Two named causes with thresholds | partial | partial | no | `weather-strip.tsx:148-151` `smoke index {n}` and `lightning window` chips; `WINDOW_CAUSE` `:25-41` gives cause words but no threshold or probability. |
| Allowed task list | yes | partial | no | `weather-strip.tsx:155-162` `spray/harvest/outdoor: {label}`; `play/weather-card.tsx:138-154` raw `status` with code in tooltip. |
| Per-task gating words | yes | partial | partial | `WINDOW_CAUSE` maps `SMOKE_RESTRICTED` → `closed - smoke`, `LIGHTNING_WINDOW` → `closed - lightning`, `TRAFFICABILITY` → `closed - ground too wet` (`weather-strip.tsx:25-41`). |
| Future-day window as estimate | no | no | no | `weather-strip.tsx:166-169` explicitly "Today only - the engine publishes no future-day verdict"; day rows carry `est.`/`settled` (`:59-65`), not the window. |
| Blocked work orders with reason | partial | partial | partial | `src/_astro/src/components/game/work-orders-desk.tsx:137-138` `pausedReason`; `:414-424` resume window open/closed; `:426-429` "Auto-cancel window not published." — no smoke/lightning cause. |
| Reschedule and settle on reopen | no | no | no | `src/_astro/src/game/action-catalog.ts:639` is only a herd preventive-health reschedule; no window-aware reschedule action. |
| Crew safety as first-class | no | no | no | No crew-safety card in these surfaces; `season-plan.ts:332-336` gives generic heat/cold danger warnings. |
| Night advance updates window + alerts | no | no | no | `src/_astro/src/components/game/day-recap-dialog.tsx:181-238` "Settled on day {n}" with completed/failed/paused orders, no window or alert refresh. |
| Alert inbox for window changes | no | no | partial | `journal-panel.tsx:39,99-109` has an alerts tab; engine alert text exists (`src/farmbench/engine/work-windows.ts:374-407`) but no client window alert card. |
| Dispatch receipt with window + hours | no | no | no | Generic `Tool receipt` (`src/_astro/src/components/common/game-ui.tsx:489-490`, raw `call.name`/`call.code` at `:543-568`). |
| Season hours ledger | no | no | no | `src/_astro/src/game/season-recap.ts:393-452` weather rows only. |
| Empty / unavailable states | yes | n/a | n/a | `weather-strip.tsx:163-169` "Work-window verdicts not published." and the today-only note; `plan-tray.tsx:47-50`. |
| Estimate / settled labels | partial | partial | no | `weather-strip.tsx:59-65` per-day `est.`/`settled`; the smoke index and lightning chip carry no estimate tag; `play/weather-card.tsx:144-148` raw code tooltip. |
| Disabled option with visible reason | no | n/a | n/a | `plan-tray.tsx:69-94` disables move buttons with only `aria-label`; `work-orders-desk.tsx` block rows show no next-window reason. |
| Accessibility of verdict pill | no | n/a | n/a | `weather-strip.tsx:104` only `aria-label="Weather strip"`; task chips are plain spans (`:158-160`); no `aria-live`; no 44 px targets. |
| Raw codes / ids on player copy | partial | partial | partial | `weather-strip.tsx:40` unknown code verbatim; `play/weather-card.tsx:144-148` raw code in title; `work-orders-desk.tsx:399-401` `{row.id}`. |

## Gaps

- **No verdict, only a row of chips.** `weather-strip.tsx:154-169` lists three task verdicts; the player must infer the day's overall state. There is no Open/Restricted/Closed pill with both cause states in its accessible name.
- **Causes have no thresholds or uncertainty.** Smoke is `smoke index {n}` (`weather-strip.tsx:148-150`) and lightning is a boolean chip (`:151`); neither shows the restriction threshold, probability or band. `SMOKE_RESTRICTED` copy in `language.ts:918-919` talks about *burning*, not spray or outdoor work, so the player's mental model can be wrong even when the chip is right.
- **Tomorrow cannot be built.** The server explicitly publishes today only (`weather-strip.tsx:166-169`) and `weather.today` is `unknown` in the protocol (`protocol.ts:3709-3712`; `observation.ts:5814-5817`). No `workWindow`, `smokeIndex` or `lightningWindow` symbol exists in the Elysia projection. A night-advance forecast would require new engine data.
- **The wrong component has the right name.** `work-window-strip.tsx:15-70` draws a crop-year planting/harvest band using `workWindowState` (`src/_astro/src/game/work-window.ts:58-134`); it is not a daily smoke/lightning verdict and must not be reused as one without a new spec.
- **Queue has no window state.** `plan-tray.tsx:15-129` reorders and removes entries but shows no blocking cause, next window or hours lost. `work-orders-desk.tsx:414-424` has a resume-window state, but `:426-429` says "Auto-cancel window not published" and no smoke/lightning cause reaches the row.
- **No reschedule settlement.** `action-catalog.ts:639` reschedules only a herd preventive-health task; there is no work-order reschedule that settles when the window reopens.
- **No crew-safety surface.** The prompt's "crew safety as a first-class consequence" has no card; `season-plan.ts:332-336` is generic and `suggestions.ts:97-99` maps heat to irrigation, not crew safety.
- **No night-advance UI.** `day-recap-dialog.tsx:181-238` settles orders but does not refresh the window or its alerts.
- **No receipt and no ledger.** Dispatch uses the generic receipt (`game-ui.tsx:489-490,543-568`), and the recap has no open/restricted/closed hours.
- **Accessibility gaps.** The strip's only aria label is `Weather strip` (`weather-strip.tsx:104`); chips are not announced with cause states; there is no live region for a window change; buttons and chips are far below 44 px (`button.tsx:21-31`).

## Proposed UX

- **Add a Morning Window card to the existing Crop desk / Farm summary**, reusing the cause map in `weather-strip.tsx:25-41` — no new desk. A verdict pill (Open / Restricted / Closed) with the date and an icon+shape+word; below it two cause rows: `Smoke index 62, restriction at 50 — blocks spray and outdoor work` and `Lightning probability 30% ± 10 — closes harvest and crew`, each with a one-line "what this closes".
- **Task chips with cause.** `Spray — closed by smoke`, `Harvest — restricted by lightning`, `Crew — closed by lightning`; icon plus text, never colour alone. Restricted chips name the holding cause.
- **Window-aware plan queue.** Extend `plan-tray.tsx` entries with `window state`, `blocking cause`, `hours already lost` and `next open window`. Add a `Replan` action that moves blocked orders into the next open window; each order keeps its place and reason. Reuse `WorkWindowStrip`'s plain-text `workWindowText` (`work-window.ts:120-134`) as the sentence style, not as the weather verdict itself.
- **Night advance.** After the day recap (`day-recap-dialog.tsx:181-238`), show tomorrow's window as an estimate band (`Restricted — smoke 45–70 (estimate), may change overnight`) and refresh the alert inbox; a published but changing verdict is never shown as a fixed word.
- **Reschedule receipt.** A dispatched job ends in the existing `ActionDialog` receipt (`action-dialog.tsx:1043-1108`) with job, window used, hours consumed and any block with cause; a blocked order keeps its queue line and shows `Next window day N`.
- **Crew safety card.** One row per crew task with `Lightning, not laziness — crew held, next safe window day N` and a link to the crew panel (`workforce-panel.tsx`); no silent skip.
- **Season hours ledger.** In the recap add open/restricted/closed hours with the work each cost, using settled numbers and `estimated` labels for projections (`season-recap.tsx:196-211`).
- **Unavailable states.** `Window unavailable — the engine has not published a verdict for this day`; `Tomorrow's window not published — today's verdict is settled`. No guessed verdict.
- **Primary flow:** Morning Window → read verdict and causes → choose an allowed job or hold one → dispatch with window and closing estimate → read receipt → replan at nightfall → find hours in the recap.

## Data and server needs

- Project a typed daily `workWindow` view on `weather.today` instead of an opaque object: `verdict`, `smokeIndex`, `smokeThreshold`, `lightningProbability`, `lightningBand`, `perTask: {spray, harvest, outdoor}`, `basis` settled/estimate, and `closingEstimate`. `WeatherView.today` is `unknown` today (`protocol.ts:3709-3712`; `observation.ts:5814-5817`).
- Project a next-day window band with p10/p90 and a `mayChange` note, or an explicit "not published" reason; the engine publishes only today (`src/farmbench/engine/work-windows.ts:94,304`).
- Project blocked work orders with `blockCause`, `hoursLost`, `nextOpenDay` and `resumeState`; today work orders are projected with coverage invariants only (`observation.ts:6047-6072`).
- Add a reschedule action with a typed preview/receipt so `previewDetails` (`preview-details.ts:20-64`) carries window, hours and cost with units, and `receiptLinesFromDetails` labels it settled.
- Add a window-change alert event with cause and affected jobs; reuse the journal alerts tab (`journal-panel.tsx:39,99-109`) and `explainCode` (`src/_astro/src/game/language.ts`). Fix the `SMOKE_RESTRICTED` text so it names spray/outdoor work, not burning (`:918-919`).
- Add a season window-hours record with settled/estimated hours so the recap can compare; keep it inside the 14-field record cap (`records.ts:167,216-232`) or as a typed view.
- Redaction: window and crew data are session data; keep provenance to the allowlist in `src/_elysia/app/src/redact.ts:25-45`.

## Accessibility

- Keyboard path: Morning Window → cause row → task chip → queue → Replan, with focus order matching the visual order; `useFocusTrap` wrapping the schedule dialog (`use-focus-trap.ts:7-59`).
- The verdict pill's accessible name includes its word plus both cause states (`Restricted — smoke above threshold, lightning low`); task chips announce their block reason in text.
- Smoke and lightning rows are never distinguished by colour alone; units are always shown (plain index, probability with uncertainty).
- Tabular figures for index, probability, hours and days (`weather-strip.tsx:50-58`; `work-orders-desk.tsx:438-440`); closing time carries an `estimate` tag everywhere.
- Reduced motion: the verdict swaps statically with a brief highlight; `global.css:216-236` disables keyframe classes.
- 360 px: the card, cause rows and queue fit one column with no horizontal overflow, and task chips are ≥44 px (current chips are 10 px and buttons 24–36 px, `button.tsx:21-31`).
- Axe: not run in this static pass. Scan the new card for labelled cause rows, a live region for window changes, duplicate ids and focus return from the schedule dialog.
- Plain copy: define work window, smoke index and lightning probability on first use; correct the smoke code text.

## Player mental model and learnability

- **Prerequisites:** smoke and lightning are different hazards — one hurts air quality and spray, the other hurts people and equipment.
- **Likely misconception:** "If it is not raining we can work." The card exists to show that a dry day can still be closed and exactly which cause closed it.
- **First success:** a blocked job rescheduled into the next open window and settled there.
- **Teaching order:** verdict → causes → allowed tasks → night advance → replan.
- **Safe practice:** a practice day with a mild restriction, so a block is seen without losing a real harvest.

## Usability risks

- **The verdict read as permanent** - prevention: show the closing estimate and tomorrow's band, never a fixed word for an unpublished future; recovery: an alert when the window changes.
- **Smoke confused with dust or fog** - prevention: name the smoke index and threshold and fix `SMOKE_RESTRICTED` copy (`language.ts:918-919`); recovery: the tooltip explains the source.
- **A lost day blamed on the game** - prevention: the block card names the cause and hours lost; recovery: the season ledger shows the pattern.
- **Tomorrow's estimate trusted as certain** - prevention: estimate styling and a "may change" note; recovery: the morning verdict is the settled one.
- **Trust risk — raw codes in player copy** - prevention: translate `code` to cause words as `weather-strip.tsx:25-41` already does and drop raw codes from tooltips (`play/weather-card.tsx:144-148`); recovery: the receipt repeats the plain cause.
- **A crew option disabled with no visible reason** - prevention: busy/off-shift crew stay grouped with reasons (`entity-options.ts:84-115`), not like `plan-tray.tsx:69-94`; recovery: the next window's crew is offered.
- **Window unavailable shown as Closed** - prevention: render `Window unavailable` distinctly from a settled verdict (`weather-strip.tsx:163-169` is the honest pattern); recovery: today's settled verdict remains visible.

## Emotional experience and pacing

- **Before:** a morning ritual — curiosity about what the day allows.
- **During:** the tension of a short window and a harvest that may not finish.
- **After:** satisfaction when the work lands before the close, or calm acceptance when the cause is clear.
- **Peak and ending:** the harvest settling as lightning closes in is the peak; the season hours ledger is the ending. Remove helplessness — a closed window always has a next step.

## Juice and feedback moments

- **Dawn verdict flips** (level 2): the pill changes with a short settle and the cause rows update; reduced motion: static swap; sound: a soft morning chime, opt-in.
- **A job settles inside the window** (level 3, earned): the order chip completes and the queue advances before the closing countdown; reduced motion: final chip state; sound: one satisfying completion, opt-in.
- **Lightning alert** (level 2): a calm amber card with the cause and affected jobs; reduced motion: static card; sound: one low note, opt-in.
- **Blocked order replanned** (level 1): the chip moves with its reason kept; reduced motion: static chip; sound: none.

## Open questions

- How far ahead should a window forecast go before it stops being trustworthy, given the engine publishes today only?
- Should smoke and lightning stay one verdict or become two separate gates the player reconciles?
- How much crew-safety detail do students need before the window feels real rather than abstract?
- Does a single verdict pill hide information a student needs for a spray-versus-harvest trade-off?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON, a tool name or a raw window code.
- [ ] Every expensive or irreversible action has a preview and a confirmation and ends in a receipt.
- [ ] The result is visible in the journal/inbox and inspectable, with the block reason kept on the queue line.
- [ ] The window verdict names both causes before any job is dispatched.
- [ ] A blocked order shows its reason and the next open window, and settles when the window reopens.
- [ ] Night advance updates the window and its alerts; tomorrow's verdict is an estimate band, never fixed.
- [ ] Smoke and lightning thresholds/uncertainty are visible, and smoke copy names spray/outdoor work.
- [ ] Crew safety appears as its own consequence, not a footnote.
- [ ] Queue > Add uses job, field and crew pickers with readable labels and grouped disabled reasons; no id is typed.
- [ ] The dispatch receipt carries the window used, hours consumed and any block with its cause.
- [ ] At 360 px the card has no horizontal overflow, chips are 44 px, axe is serious/critical clean, and the verdict's accessible name includes both cause states.
- [ ] A test names the behaviour: a rescheduled order settles when the window reopens, and an unpublished verdict reads unavailable.

## Core dependencies (out of scope)

- Work-window computation from weather flags, the smoke and lightning drivers, and the per-day cache are engine-owned (`src/farmbench/engine/work-windows.ts:66-67,94,304`); the UI displays the verdict.
- Work-order gating and the set of operations a window can close are engine rules; the UI names them and never widens them.
- Alerts and the night advance come from the engine's window state; the UI does not invent a forecast (`src/farmbench/engine/work-windows.ts:374-407`).
- Any value the engine does not publish keeps an honest unavailable state with a reason.
