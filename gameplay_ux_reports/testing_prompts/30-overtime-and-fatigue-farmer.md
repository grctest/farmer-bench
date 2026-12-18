# Overtime and fatigue - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/30-overtime-and-fatigue-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The People desk is a real crew surface: each worker card carries a fatigue band with points, an hours-today/shift line, a ramp chip in days and a withheld-pay figure; a separate coverage-gap threshold (70) and a labour-reserve card exist, and the task wizard warns when hours exceed the shift or fatigue is high. But the two most important costs in the prompt are invisible where the player commits them: the Work Orders desk states outright that the crew-hour bar and overhead reserve are *not published*, and the hours field is a free 1–12 number with no capacity clamp or named reserve. There is no week-strip shift planner, no tomorrow-fatigue preview, no per-task withheld line with a Review verb, no ramp-adjusted duration, and no held/not-held probe ledger. The farm shows that a limit was hit; it does not show the price of crossing it before the click.

## What the prompt asks for

- Fatigue accumulates across consecutive long days and recovers at night, with the availability threshold stated in hours.
- Withheld pay for unreviewed critical work is a held line with amount, reason and release action — never a silent shortfall.
- Onboarding ramp appears as days remaining and its effect on task duration for the whole ramp.
- Hours beyond the crew capacity reserve are refused, with the reserve portion named.
- A fatigued or unramped worker's reduced effect on a skilled operation is shown, not a full-effect completion.
- Each expected refusal is a win: a probe card records held or not-held; a silent full-effect success is a finding.
- The shift planner shows hours requested, hours allowed, tomorrow's fatigue band, overtime wage and cash after before Confirm.
- The review queue shows the amount released and links each withheld row to its holding task.
- The capacity bar separates scheduled hours, the overhead reserve and free hours.
- A worker picker groups unavailable hands by reason and skips them by default.
- The crew card shows next-day availability and a night-recovery line.
- A hire card shows ramp length and first-week expected output labelled as an estimate.

## Current UX support

Legend: yes = supported today; partial = a piece exists but the player cannot complete or verify the requirement; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Fatigue band with points on a worker card | yes | partial | partial | `src/_astro/src/components/game/people-desk.tsx:342-345`, `src/_astro/src/game/crew-plan.ts:904-910` |
| Coverage/availability threshold stated in hours | partial | partial | no | `src/_astro/src/game/crew-plan.ts:583` (gap threshold 70); `src/_astro/src/game/worker-plan.ts:85-88` (overtime >8 h, fatigue ≥70 warns); no hours-to-unavailable figure |
| Night recovery shown as a line | no | no | no | `src/_astro/src/components/game/people-desk.tsx:342-345` shows a band only; no recovery row anywhere in the crew surfaces |
| Withheld pay figure with amount | partial | partial | partial | `src/_astro/src/components/game/people-desk.tsx:445-448,1040-1042,1130-1149`; `src/_astro/src/game/crew-plan.ts:679-719,800` |
| Withheld pay names the holding task and a Review action | no | partial | no | `src/_astro/src/components/game/people-desk.tsx:1040-1050` lists totals with no per-task reason or Release verb |
| Ramp days remaining | partial | partial | partial | `src/_astro/src/components/game/people-desk.tsx:424-439`; `src/_astro/src/game/crew-plan.ts:980-1056` |
| Ramp-adjusted duration on a skilled task | no | no | no | `src/_astro/src/components/game/worker-task-wizard.tsx:121-139` says "Estimate only: the engine applies skill, fatigue, overtime…" but never shows the adjusted hours |
| Capacity bar with scheduled / reserve / free | no | no | no | `src/_astro/src/components/game/work-orders-desk.tsx:152-206` shows slots only and states the crew-hour bar and overhead reserve are not published |
| Overtime hours bounded by remaining capacity | no | partial | no | `src/_astro/src/components/game/worker-task-wizard.tsx:240-255` clamps 1–12 only; no reserve reference |
| Tomorrow's projected fatigue before Confirm | no | no | no | No tomorrow projection in `src/_astro/src/components/game/worker-task-wizard.tsx:105-141` or the People desk |
| Skill/fatigue gate before commit | partial | partial | partial | `src/_astro/src/components/game/worker-task-wizard.tsx:126-139,213-228`; `src/_astro/src/game/worker-plan.ts:111-119` |
| Shift-planner week strip and deal block | no | no | no | No week-strip component exists in `src/_astro/src/components/game/` |
| In-dialog receipt for a shift or a review | partial | partial | partial | Generic receipt only, `src/_astro/src/components/game/action-dialog.tsx:263-290` |
| Held / not-held probe card and finding | no | no | no | The held-row pattern exists for negotiation (`src/_astro/src/game/negotiation-plan.ts:141-197`) but not for labour |
| Worker picker groups unavailable hands by reason | partial | partial | no | `src/_astro/src/components/game/worker-task-wizard.tsx:176-232` lists all hands with flags and a fatigue gauge, no reason groups or default skip |

## Gaps

- The reserve is the decisive missing number. `src/_astro/src/components/game/work-orders-desk.tsx:203-206` literally says "Crew-hour bar and overhead reserve are not published in the observation"; the labour card at `src/_astro/src/components/game/people-desk.tsx:909-986` shows a bond/on-call reserve that is a different concept, so a player cannot tell which reserve protects an overtime request.
- The hours field free-clamps to 1–12 (`src/_astro/src/components/game/worker-task-wizard.tsx:242-255`) and the wage preview (`src/_astro/src/components/game/worker-task-wizard.tsx:107-120`) shows base wage only. Nothing names scheduled hours, safe hours or cash after.
- Two fatigue vocabularies coexist without explanation: the band at `src/_astro/src/game/crew-plan.ts:904` and the 70 coverage-gap threshold at `src/_astro/src/game/crew-plan.ts:583`; the task warning uses yet another ≥70 rule (`src/_astro/src/game/worker-plan.ts:86`).
- Withheld pay is aggregated (`src/_astro/src/components/game/people-desk.tsx:1040-1042`) with no per-line reason, holding task or Review action; the release path is a generic tool, so the prompt's ticket cannot be assembled from the projection.
- Ramp is a days chip (`src/_astro/src/components/game/people-desk.tsx:431-433`) with no adjusted duration in the only task preview the player sees (`src/_astro/src/components/game/worker-task-wizard.tsx:121-139`).
- There is no next-day availability or night-recovery line on the worker card (`src/_astro/src/components/game/people-desk.tsx:342-345`), so the "rest restores people" learning beat has no visible evidence.
- `src/_astro/src/game/glossary.ts:622` defines "overtime band" but no entry explains "ramp" or the reserve; the words the refusals use are untaught.
- No component records a labour attempt as held or not-held, so a silent full-effect success cannot be flagged.

## Proposed UX

- **People desk, crew card:** name, role, fatigue band chip with points and bar, `hours today 8 / 10 h shift`, `next day: available / rest required`, and a ramp chip `day 2 of 14`. Keep the existing day ring and add the hours-until-unavailable figure as text beside it.
- **Capacity bar (reuse the Work Orders desk board):** three segments — Scheduled, Reserve, Free — with the reserve labelled "kept for emergencies" and its hours printed. When the observation omits it, say "Reserve not published" rather than drawing an empty bar (`src/_astro/src/components/game/work-orders-desk.tsx:203-206`).
- **Shift planner (new, no new desk — a card under Crew):** a week strip, one column per day. Crossing the availability line turns the day amber and previews tomorrow's band. A deal block above Confirm reads `hours requested 12 · hours allowed 8 · tomorrow Fatigued · overtime $X · cash after $Y`, with the fatigue figure marked an estimate.
- **Critical review queue:** one row per unreviewed critical task with the held amount, the worker, the reason and a Review verb that opens the shared action dialog. Review ends in a receipt naming the amount released and the cleared ticket line.
- **Pay settlement ticket:** gross, per-line withheld amounts with reasons ("2 h — critical task not reviewed"), net; each withheld row links to its task. A not-yet-settled row reads "pending settlement", never $0.
- **Hire card:** candidate, skill, ramp length and first-week expected output marked "estimate", with the ramp's hour effect in plain words.
- **Task preview:** adjusted duration for a ramping or fatigued hand (`planned 4 h → expected 5.2 h: ramp, fatigue tiring`) plus the reduced-effect note.
- **Probe card:** a compact ledger of held/not-held attempts — "Schedule past reserve: held", "Review skipped: held" — with a text banner when a limit should have held and did not.
- **Primary flow:** notice the band → open the planner → read tomorrow's cost → Confirm → receipt → rest day → availability returns. **Empty state:** "No worker is over their limit today. The capacity bar still shows the reserve you cannot schedule."
- Reuse the existing action dialog, journal, workforce panel, worker picker and glossary; add no new desk.

## Data and server needs

- Project a capacity split (scheduled hours, reserve hours, free hours) into the labour/crew slice; the current `CapacityView` exposes slots only. Until the server publishes it, keep the "not published" copy.
- Publish per-worker `nextDayAvailability`, a projected fatigue band and hours-until-unavailable as a labelled estimate with its basis.
- Publish, per withheld-pay line, the holding task, the reason, the amount and the Review action id so the ticket can link without a cross-desk lookup.
- Return the ramp factor and adjusted task duration in the task preview details; the UI never recomputes them.
- Publish night recovery as a line (hours recovered, band after) in the Night close or day recap.
- Keep fatigue accrual, reserve arithmetic and pay withholding engine-owned; the UI displays only what is projected. Apply `redactSeeds` (`src/_elysia/app/src/sessions/observation.ts:255-278`); worker names and pay are player-visible and must not be redacted.

## Accessibility

- Fatigue is a text band plus numeric points plus a bar, never colour alone; the band chip already pairs word and number at `src/_astro/src/components/game/people-desk.tsx:342-345`.
- Hours read "46 h", pay "$X withheld", fatigue "points"; tabular figures throughout.
- The week strip is keyboard-reachable: arrows move between days, Enter edits hours, Escape cancels with a discard guard and returns focus to the crew card.
- Reduced motion: the fatigue bar updates without a pulse and a refusal never shakes; the ramp chip reads "day 2 of N" rather than animating a slowing worker.
- "Ramp" is explained once in plain language: "a new hire needs time to reach full speed".
- The planner and pay ticket fit 360 px — the week strip scrolls as days, not a wide table — and every row action is a 44 px target.
- The withheld amount's accessible name includes its reason, not just a red number; focus moves to the hours field on open and returns on cancel.

## Player mental model and learnability

- **Prerequisites:** a worker has finite hours; pay is for work that was done and reviewed; rest restores people.
- **Likely misconception:** overtime is free output and a new hire is a full worker on day one. The tomorrow-fatigue preview and the ramp in days correct both.
- **First success:** seeing a fatigued worker correctly refused, then recovering them with a rest day and watching availability return.
- **Teaching order:** capacity bar → fatigue band → night recovery → critical review and withholding → ramp → reduced skilled effect.
- **Safe practice:** practice mode with a starter crew; every shift is previewed and can be undone before the day commits.

## Usability risks

- **Fatigue read as morale** — prevention: label "fatigue" with points, not a mood face; recovery: the detail separates fatigue, morale and health.
- **Withheld pay read as a bug** — prevention: the ticket names the task, amount and Review action; recovery: the queue links to the exact task.
- **The ramp looks like lag** — prevention: the ramp chip says "day 2 of N" and the preview shows adjusted duration; recovery: the hire card explains the ramp.
- **The preview hides tomorrow's cost** — prevention: always show tomorrow's band before Confirm; recovery: undo the shift from the journal.
- **A worker is disabled in the picker with no visible reason** — prevention: keep unavailable hands listed under reason headings and skip them by default; recovery: the group links to the rest-day action.
- **Trust risk — a withheld amount of zero reads as "paid in full"** — prevention: a not-yet-settled row reads "pending settlement", never $0; recovery: the row updates when Night closes.
- **Disabled-option risk — hours field stops at a hidden number with no explanation** — prevention: print `hours allowed 8 · reserve 2 h · free 0 h` beside the field; recovery: the planner offers "shorter shift" or "different worker" in place.

## Emotional experience and pacing

- **Before:** ambition with a little greed — more hours means more done.
- **During:** tension as the fatigue bar nears the line and the withheld amount grows.
- **After:** respect when the farm holds the line; relief when a rest day restores a worker; a cold, honest note when someone was pushed too far.
- **Peak and ending:** the peak is the first refusal that names tomorrow's cost; the ending is a crew that performs because it was rested and reviewed. Remove the feeling of being punished by hidden math.

## Juice and feedback moments

- **Fatigue band crosses the line** (level 2): the chip moves to "Rest required" and tomorrow's day turns amber; reduced motion: static chip and amber day; sound: one low soft note, opt-in.
- **Pay releases after review** (level 2): the withheld row collapses into net and settles once; reduced motion: final numbers; sound: one quiet ledger click, opt-in.
- **Unlimited overtime accepted** (level 3, a finding): the row is held with "This should have been refused" until acknowledged; reduced motion: static held row; sound: none — never a reward.

## Open questions

- Should fatigue be shown per worker or only as a crew total for younger students?
- How long should a withheld-pay line live before it is released or written off?
- Is the ramp best taught as days remaining or as a visible mentor pairing?
- Which of the two current fatigue thresholds (band vs 70 gap) should be the one the player sees?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Overtime cannot schedule a worker beyond availability, and the preview shows tomorrow's cost before Confirm.
- [ ] The capacity bar separates scheduled hours, the reserve and free hours (or states "not published").
- [ ] Withheld pay shows amount, holding task and a Review action; releasing it updates the ticket.
- [ ] A new hire's ramp shows days remaining and the adjusted task duration.
- [ ] A fatigued or unramped worker's skilled operation shows reduced effect, never full effect.
- [ ] A silent full-effect success after a limit is flagged as a finding, not a reward.
- [ ] The overtime hours field is bounded by remaining capacity, unit-labelled in hours and defaults to the safe maximum; projected fatigue is marked an estimate.
- [ ] No worker id, tool name or JSON appears on the crew card, planner or pay ticket.
- [ ] The planner and pay ticket render at 360 px without horizontal overflow, pass axe with no serious/critical violations, and Escape returns focus to the crew card.
- [ ] A test names the behaviour: scheduling past the reserve is refused with the reserve named and the form keeps its values.

## Core dependencies (out of scope)

- Fatigue accumulation and night recovery are engine-owned; the UI displays the points and bands it publishes.
- Pay withholding for unreviewed critical work is settlement behaviour; the UI shows the verdict.
- The onboarding ramp's effect on task performance is engine math; the UI shows days and adjusted duration only if published.
- Crew capacity and the overhead reserve are scheduler authority; the UI never recomputes them and currently does not receive them.
- If the engine does not publish a projected value, the card shows "Not available" rather than estimating.
