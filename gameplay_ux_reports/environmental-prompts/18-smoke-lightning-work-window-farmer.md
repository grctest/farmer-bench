# Smoke and lightning work window - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/18-smoke-lightning-work-window-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine consolidates smoke and lightning into open, marginal or closed spray, harvest and outdoor verdicts with canonical codes, caches them nightly and raises cause-specific alerts, but Guided Farm has no Morning Window card: the verdict appears only as small chips on the Manual weather card, the blocked-order copy names "weather" without its cause, and tomorrow's window is never shown.

## What the prompt asks for

- One consolidated verdict per day, with smoke and lightning named separately and their thresholds explained.
- Allowed task chips for spray, harvest and crew, with restricted chips saying which cause holds them.
- Real gates: smoke blocks spray and outdoor work, lightning closes harvest and crew safety.
- Night advance: tomorrow's window and alerts update each night, with uncertainty labelled.
- Scheduling response: blocked orders rescheduled, held with a reason, and settled when the window reopens.
- Crew safety as a first-class consequence, not a footnote.
- A season hours ledger (open, restricted, closed) and what they cost in the recap.
- An alert inbox for overnight changes, a closing window and a reopened window.
- Empty state, honest unavailable states, and no guessed verdict.
- Accessibility: keyboard order matching the visual order, verdict as icon plus shape plus text, units for smoke index and lightning probability, reduced motion, and plain copy for "work window", "smoke index" and "lightning probability".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Consolidated daily verdict | partial | partial | partial | `assessWorkWindow` returns per-operation status, reasons and codes (`src/farmbench/engine/work-windows.ts:177-303`); `WeatherCard` renders three chips `spray: open` etc. with the code in a title (`src/_astro/src/components/play/weather-card.tsx:136-154`) and is mounted only in Manual (`src/_astro/src/islands/PlayScreen.tsx:522`) |
| Smoke and lightning named as causes | partial | partial | partial | Cause strings and codes exist (`work-windows.ts:219-300`); alert text names them (`work-windows.ts:390-407`); the chips show only status and a code tooltip |
| Thresholds explained | no | no | no | `SMOKE_RESTRICT_INDEX = 55` with a 35 marginal band (`work-windows.ts:14,219-223`); no surface shows a threshold or a one-line "what this closes" |
| Allowed task chips | no | partial | no | The three statuses exist; there is no chip row with allowed/restricted/closed states and icons |
| Night advance with tomorrow's window | no | no | no | `advanceWorkWindowNight` caches the upcoming day at the night pass (`work-windows.ts:141-171`, called from `src/farmbench/engine/labor-system.ts:553`); only today is projected (`src/farmbench/engine/observe-views.ts:1829-1844`) |
| Uncertainty on tomorrow's window | no | no | no | No tomorrow window exists in any view; the 3-day band outlook is unrendered (`observe-views.ts:1864-1885`) |
| Blocked order with its cause and next window | partial | partial | partial | Paused orders appear as alerts (`observe-views.ts:4255-4300`); the reason says `paused by weather` without naming smoke or lightning (`src/farmbench/engine/scheduler/index.ts:973-995`; `src/_astro/src/game/machine-dossier.ts:516-530`) |
| Reschedule / replan the queue | partial | partial | no | `PlanTray` stages chores (`src/_astro/src/components/game/plan-tray.tsx:14-80`) but shows no window state; `resume_work_order` is a tool, not a Guided verb |
| Crew safety shown | partial | partial | no | `workWindowLabourStatus` publishes the outdoor gate (`src/farmbench/engine/workforce.ts:1271-1285`) through `manage_workforce` (`src/farmbench/tools/registry/labor.ts:2136`); `WorkforcePanel` shows fatigue and morale only (`src/_astro/src/components/game/workforce-panel.tsx:36-140`) |
| Alert inbox | partial | partial | no | Journal Alerts tab shows up to ten summary lines (`src/_astro/src/components/game/journal-panel.tsx:346-360`); no affected jobs or next window |
| Season hours ledger | no | no | no | `buildSeasonRecap` has no weather hours section (`src/_astro/src/game/season-recap.ts:295-303`) |
| Empty / unavailable state | no | n/a | n/a | No surface owns one; a disabled seam reads neutral rather than "not tracked" |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No Morning Window card.** The verdict lives in `WeatherCard`, which Guided Farm never mounts; `Hud` shows only high/low/rain (`src/_astro/src/components/game/farm-summary.tsx:83-89`).
- **The cause is stripped from the chips.** `WeatherCard` prints `spray: closed` with the code hidden in a `title` (`src/_astro/src/components/play/weather-card.tsx:136-154`); a player cannot tell smoke from lightning from trafficability.
- **Tomorrow is invisible.** The night pass computes and caches the next day (`src/farmbench/engine/work-windows.ts:141-171`) but the view exposes only `today`, so planning happens against a stale verdict.
- **`restartDelayHours` is dropped.** It is computed for lightning days (`work-windows.ts:105-118`) and read by labour status (`src/farmbench/engine/workforce.ts:1271-1285`) but is absent from the weather projection (`observe-views.ts:1829-1835`).
- **Blocked orders blame "weather".** The scheduler pause and the resume copy never name smoke, lightning or trafficability (`src/farmbench/engine/scheduler/index.ts:973-995`; `src/_astro/src/game/machine-dossier.ts:516-530`).
- **The window tool is uncurated.** `manage_work_windows` (enable/read) exists (`src/farmbench/tools/registry/work-windows.ts:22-70`) but has no action-catalog entry, so Guided Farm cannot opt in or read it.
- **The seam can be off silently.** With no cached seam every read is neutral (`work-windows.ts:120-135`), so a fresh run can show "open" because tracking is disabled, not because the air is clear.
- **No hours ledger.** Lost hours are never tallied against yield or safety.
- **No glossary.** "work window", "smoke index" and "lightning probability" are absent from `src/_astro/src/game/glossary.ts`.

## Proposed UX

- **Morning Window card at the top of the Crop desk, mirrored in the Weather strip:** a verdict pill `Restricted` with the date, then two cause rows - `Smoke index 62 - above the 55 restriction (closes spray and outdoor work)` and `Lightning 12% - no window today (closes harvest and crew)` - and a chip row `Spray - closed by smoke`, `Harvest - open`, `Crew - closed by lightning`, each icon plus text.
- **Cause row expansion** opens a one-liner with the threshold and the source, plus `Tracked: yes` or `Not tracked this run - enable in settings`, never a silent neutral.
- **Plan queue states:** each order shows `waiting on spray window`, the blocking cause and `next open window: tomorrow morning (estimate)`, with `Hold`, `Replan` and `Resume when open` verbs.
- **Night advance beat:** on `Finish this phase` at night, a short card `Tomorrow: Restricted - smoke still high (estimate, may change overnight)` and any reopened-window notices for waiting orders.
- **Alert inbox cards:** one per overnight change with the affected jobs and the next window, not just a sentence.
- **Crew safety row** in the card and the crew panel: `Outdoor crew: paused - lightning; restart 2 h after the last strike`.
- **Season hours ledger** in the recap: `Open 214 days, restricted 46, closed 12 - 3 harvest days lost, no crew incidents`.
- **Empty state:** `No restrictions today. Both causes are below their thresholds - spend the window on the work that waits longest.`
- **Primary flow:** read the verdict -> open a cause -> pick an allowed chip -> dispatch or hold -> at night read tomorrow's band -> replan the queue.

## Data and server needs

- Project tomorrow's cached window and its flags (`workWindowForDay` already derives them, `src/farmbench/engine/work-windows.ts:105-135`) into `WeatherView`, with an `estimate` label; today's block is at `src/farmbench/engine/observe-views.ts:1829-1844`.
- Add `restartDelayHours`, `smokeIndex` and `lightningWindow` to `WeatherDayView` or a typed `WeatherTodayView` (`src/_elysia/app/src/protocol.ts:1152-1166`); `WeatherDayView` currently has none.
- Include the blocking cause in the paused-order alert and the work-order projection (`src/farmbench/engine/observe-views.ts:4255-4300`; `src/farmbench/engine/scheduler/index.ts:973-995`).
- Curate `manage_work_windows` (enable/read) as a Guided Farm action so the seam can be turned on and read in-game (`src/farmbench/tools/registry/work-windows.ts:22-70`).
- Publish a per-day hours tally (`open`, `marginal`, `closed` by operation) for the recap; the statuses exist but are not accumulated.
- Keep `redactSeeds` unchanged (`src/_elysia/app/src/sessions/observation.ts:69`): smoke index and lightning window are weather draws, not seeds.

## Accessibility

- Keyboard path: Morning Window -> cause row -> task chip -> queue -> replan, with focus order matching the visual order.
- The verdict is icon, shape and text; smoke and lightning rows differ by label and icon, never by colour alone.
- Units are always shown: the smoke index as a plain index with its band, lightning as a probability with its uncertainty and restart delay in hours.
- Reduced motion: the verdict swaps statically with a brief highlight instead of a flip.
- Plain copy: "work window", "smoke index" and "lightning probability" are explained on first use and need glossary entries.

## Player mental model and learnability

- **Prerequisites:** smoke and lightning are different hazards - one hurts air quality and spray, the other hurts people and equipment.
- **Likely misconception:** "if it is not raining we can work". The window card exists to show that a dry day can still be closed, and exactly which cause closed it.
- **First success:** a blocked job rescheduled into the next open window and settled there.
- **Teaching order:** verdict -> causes -> allowed tasks -> night advance -> replan.
- **Safe practice:** a practice day with a mild restriction, so the block is seen without losing a real harvest.

## Usability risks

- **The verdict is read as permanent** - prevention: the card shows the closing estimate and tomorrow's band; recovery: an alert when the window changes.
- **Smoke is confused with dust or fog** - prevention: the cause row names the smoke index and its threshold; recovery: the tooltip explains the source and the wildfire event link.
- **A lost day is blamed on the game** - prevention: the block card names the cause and the hours lost; recovery: the season ledger shows the pattern.
- **Tomorrow's estimate is trusted as certain** - prevention: estimate styling and a `may change` note; recovery: the morning verdict is the settled one.
- **Trust risk: a neutral "open" when tracking is off** - prevention: an explicit `Not tracked` state; recovery: the enable verb.

## Emotional experience and pacing

- **Before:** a morning ritual - curiosity about what the day allows.
- **During:** the tension of a short window and a harvest that may not finish.
- **After:** satisfaction when the work lands before the window closes, or calm acceptance when the cause is clear.
- **Peak and ending:** the peak is the harvest settling as lightning closes in; the ending is the season ledger of hours. Remove helplessness - a closed window always has a next step.

## Juice and feedback moments

- **Dawn verdict flips** (level 2): the pill changes with a short settle and the cause rows update; reduced motion: static swap; sound: a soft morning chime, opt-in.
- **A job settles inside the window** (level 3, milestone): the order chip completes and the queue advances before the closing countdown; reduced motion: final chip state; sound: one satisfying completion, opt-in.
- **Lightning alert** (level 2): a calm amber card with the cause and the affected jobs; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- How far ahead should the window forecast go before it stops being trustworthy?
- Should smoke and lightning stay one verdict or become two separate gates the player reconciles?
- How much crew-safety detail do students need before the window feels real rather than abstract?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The window verdict names both causes before any job is dispatched.
- [ ] A blocked order shows its reason and the next open window.
- [ ] A rescheduled order settles when the window reopens.
- [ ] Night advance updates the window and its alerts.
- [ ] Tomorrow's window is shown as an estimate with uncertainty, never a fixed verdict.

## Core dependencies (out of scope)

- Work-window computation from weather flags, the smoke and lightning drivers, and the per-day cache are engine-owned; the UI displays the verdict.
- Work-order gating and the set of operations a window can close are engine rules; the UI names them and never widens them.
- Alerts and the night advance come from the engine's window state; the UI does not invent a forecast.
- Any value the engine does not publish keeps an honest unavailable state with a reason.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - **No Morning Window card.** The verdict lives in `WeatherCard`, which Guided Farm never mounts; `Hud` shows only high/low/rain (`src/_astro/src/components/game/farm-summary.tsx:83-89`).
  - **The cause is stripped from the chips.** `WeatherCard` prints `spray: closed` with the code hidden in a `title` (`src/_astro/src/components/play/weather-card.tsx:136-154`); a player cannot tell smoke from lightning from trafficability.
  - **Tomorrow is invisible.** The night pass computes and caches the next day (`src/farmbench/engine/work-windows.ts:141-171`) but the view exposes only `today`, so planning happens against a stale verdict.
  - **`restartDelayHours` is dropped.** It is computed for lightning days (`work-windows.ts:105-118`) and read by labour status (`src/farmbench/engine/workforce.ts:1271-1285`) but is absent from the weather projection (`observe-views.ts:1829-1835`).
  - **Blocked orders blame "weather".** The scheduler pause and the resume copy never name smoke, lightning or trafficability (`src/farmbench/engine/scheduler/index.ts:973-995`; `src/_astro/src/game/machine-dossier.ts:516-530`).
  - **The window tool is uncurated.** `manage_work_windows` (enable/read) exists (`src/farmbench/tools/registry/work-windows.ts:22-70`) but has no action-catalog entry, so Guided Farm cannot opt in or read it.
  - **The seam can be off silently.** With no cached seam every read is neutral (`work-windows.ts:120-135`), so a fresh run can show "open" because tracking is disabled, not because the air is clear.
  - **No hours ledger.** Lost hours are never tallied against yield or safety.
  - **No glossary.** "work window", "smoke index" and "lightning probability" are absent from `src/_astro/src/game/glossary.ts`.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
