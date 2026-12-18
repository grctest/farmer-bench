# Seasonal-hiring farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/87-seasonal-hiring-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The People desk is a real workforce workspace: worker cards show morale out of 100, fatigue, ramp days and night exposure, coverage gaps carry plain reasons, a payroll board shows the deadline and withheld pay, an employer-obligations card shows the reserve bond and on-call head, and both `get_hire_market` and `hire_worker` are Guided Farm actions. Missing are the timing layer and the decision surfaces: no Season strip with peak bands, no candidate cards with skill/reliability/wage ask and a surge badge, no ramp card with a completion date and first productive day, no morale/resignation bands with reasons, and no `set_labour_reserve` or `resolve_night_emergency` action, so the emergency card cannot be acted on.

## What the prompt asks for

- Read the labour market before spending: pool depth, skill, reliability, wage ask, surge pricing, crew slots, fatigue, morale and payroll state.
- Hire into depth: hire ahead of a peak, see the onboarding ramp as days remaining with a completion date and first productive day, and compare a cheap low-skill hire with a pricier ready-now one.
- Keep the crew: fatigue, hours, pay lateness, housing and injuries feed morale and resignation-risk bands with plain reasons.
- Pay on time: payroll settles before deadline, wages and comp premium are separate lines, a partial payment stays visible, nothing charged twice.
- Emergency cover: an on-call reserve with a bond shows what it covers, what an uncovered night loses and what the bond costs.
- A season recap comparing a thin crew with a timely crew.
- Hire preview with wage, surge multiplier, first-week cost, ramp length and first productive day; receipts with `Do another`.
- No raw worker id as a primary label; bounded, unit-labelled, defaulted controls.
- Unavailable candidates listed with a reason; "no date estimate" never reads as "no risk".

## Current UX support

Legend: yes = named surface; partial = generic/flat; no = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Season strip with peak bands and today marker | no | no | no | no such component in `src/_astro/src/components/game/people-desk.tsx` |
| Hire market browse | partial | no | partial | `get_hire_market` `src/_astro/src/game/action-catalog.ts:1513-1517`; no candidate cards |
| Hire worker action | yes | partial | partial | `hire_worker` `src/_astro/src/game/action-catalog.ts:671-679`; field hints `:645-650` |
| Candidate card: skill, reliability, wage, surge | no | no | no | worker cards show the *employed* crew only `src/_astro/src/components/game/people-desk.tsx:291-500` |
| Ramp days remaining | partial | no | no | `src/_astro/src/components/game/people-desk.tsx:424-436`; `src/_astro/src/game/crew-plan.ts:263-302` |
| Ramp completion date / first productive day | no | no | no | no such readout |
| Morale band and reasons | partial | no | no | `Morale N/100` `src/_astro/src/components/game/people-desk.tsx:364-367` |
| Resignation-risk band | no | no | no | no risk band in People desk |
| Payroll deadline, wages due, withheld | partial | partial | partial | `src/_astro/src/components/game/people-desk.tsx:1025-1049` |
| Pay payroll | yes | partial | partial | `src/_astro/src/game/action-catalog.ts:1520-1526`; button at `people-desk.tsx:1050-1059` |
| Wages and comp premium as separate lines | no | partial | no | no comp line in the payroll table `:1066-1153` |
| On-call reserve bond and head | partial | no | no | `src/_astro/src/components/game/people-desk.tsx:961-983`; set action uncatalogued |
| Resolve a night emergency | no | no | no | `resolve_night_emergency` absent from `src/_astro/src/game/action-catalog.ts` |
| Season recap: thin vs timely crew | no | no | no | no hiring section in `src/_astro/src/components/game/season-recap.tsx` |
| In-dialog receipt with `Do another` | partial | partial | partial | `src/_astro/src/components/game/action-dialog.tsx:1043-1133` generic |

## Gaps

- No Season strip: the People desk has no peak bands, today marker or headcount-vs-demand line, so the player cannot "hire ahead of a peak".
- `get_hire_market` exists as an action (`src/_astro/src/game/action-catalog.ts:1513-1517`) but there is no candidate-card drawer; hiring is opened from a generic quick action or More Tools.
- Ramp information is a short note (`src/_astro/src/components/game/people-desk.tsx:424-436`, `src/_astro/src/game/crew-plan.ts:263-302`) with no completion date or first productive day, so "hired" and "ready" are not distinct visible states.
- Morale is a raw number out of 100 (`src/_astro/src/components/game/people-desk.tsx:364-367`); there is no band word and no resignation-risk band with contributing reasons.
- Coverage gaps do carry plain reasons (`src/_astro/src/components/game/people-desk.tsx:678-705`, `src/_astro/src/game/crew-plan.ts:592-662`), but fatigue/morale/pay-lateness inputs are not grouped into one retention card.
- No workers' comp premium line in payroll; a partial payment is not a visible toggle in the Payroll card.
- The reserve card reads a bond and on-call head (`src/_astro/src/components/game/people-desk.tsx:961-983`) but `set_labour_reserve` and `resolve_night_emergency` are absent from the action catalog, so the reserve and emergency actions cannot be performed in Guided Farm.
- No season recap compares crew timing strategies.
- The receipt is generic (`src/_astro/src/components/game/action-dialog.tsx:1043-1133`); no ramp date or surge line is guaranteed.
- Worker ids are shown as mono text beside names in the payroll table (`src/_astro/src/components/game/people-desk.tsx:1103-1107`), acceptable as secondary text but not as the only label.

## Proposed UX

- **Season strip** at the top of the People desk: four phase bands with planting/harvest peak markers, a today marker, a headcount line against expected demand and a payroll-deadline ring, with a text/table toggle at 360 px.
- **Hire market drawer** (over the desk, not a new desk): candidate cards with name, role, skill band + number, reliability band, wage/day, certifications, shift preference and a surge tag when the week is peak. A "wait until off-peak" comparison sits in the same preview.
- **Hire preview** reusing `ActionDialog`: read-only wage with surge as a separate line, shift select, start date defaulted to tomorrow and bounded inside the hiring window, estimated first-week cost, ramp length, first productive day and cash after.
- **Ramp card**: "Onboarding - 8 of 14 days. Fully capable on Mar 22." with a progress bar and a link to the task planner using the ramp (the plan queue already exists).
- **Crew morale panel**: one row per worker with fatigue hours, week hours, pay status, housing, injury, morale band chip and resignation-risk band chip; expanding lists the contributing reasons.
- **Emergency cover card**: on-call head, bond, published emergency kinds with hours/wage, and covered vs uncovered loss, with a Resolve action routed through a new catalog entry.
- **Payroll card** gains a partial-payment toggle and a separate comp premium line; `Do another` on every receipt.
- **Season recap** section comparing a thin crew with a timely crew in money and days.
- **Reused building blocks**: Office dialog, Shop, Records, More Tools, plan queue, suggestions, inbox, farm map, holdings, crew panel, weather, action dialog, schema-driven forms, entity pickers, AI cockpit.

## Data and server needs

- Expose `set_labour_reserve` and `resolve_night_emergency` in the Guided Farm catalog; publish hire-market candidates with skill, reliability, wage ask, certifications, shift and surge multiplier from the server rather than deriving them in the UI.
- Publish ramp completion date and first productive day, morale band + reasons, and resignation-risk band + reasons in the worker view; where no date is published, say "no date estimate".
- Publish covered and uncovered loss, bond cost and emergency kinds in `LabourDeskView` (`src/_elysia/app/src/protocol.ts:1900-1912`).
- Publish wages and workers' comp premium as separate payroll lines and keep partial payments visible with their remainder.
- Publish peak bands and expected demand for the season strip; an unpublished figure stays "Not published" rather than a guessed demand.
- Worker names are published labels; keep ids as secondary text through `src/_elysia/app/src/redact.ts:47-95`.

## Accessibility

- Keyboard: People desk → Season strip → Hire market → candidate card → preview → confirm; focus trapped and restored in dialogs (`src/_astro/src/components/game/office-dialog.tsx:643`).
- No colour-only status: peak, surge, fatigue, morale and resignation each carry an icon and word.
- Units and tabular figures: "$38/day", "8 of 14 ramp days", "$2,410 due in 3 days".
- Season strip and morale history have text summaries and a table toggle.
- Reduced motion stops strip and count-up animation (`src/_astro/src/styles/global.css:216`); settled numbers appear immediately.
- 360 px: strip, candidate cards and payroll card stack to one column with phase bands wrapping; 44 px targets; names match visible band words; axe clean.

## Player mental model and learnability

- **Prerequisites:** work takes people and time; workers are paid whether or not work finishes; a new worker is not instantly productive.
- **Likely misconception:** a hire is productive on day one, and more workers always means more output. The ramp card and capacity bar must show "hired" vs "ready".
- **First success:** hire one worker before a small peak and watch the ramp complete into a scheduled shift the queue uses.
- **Teaching order:** payroll → hiring/ramp → scheduling/rest → morale/resignation → reserve → year-over-year planning.
- **Safe practice:** practice mode with forgiving payroll; hiring previewed and cancellable; reserve unsettable before an emergency night.

## Usability risks

- **Peak surge pricing discovered after hiring** - prevention: surge multiplier and expiry on the card and in preview; recovery: a "wait until off-peak" comparison in the same dialog.
- **The ramp is read as sick leave** - prevention: say "works at reduced capacity until Mar 22"; recovery: the planner shows reduced output.
- **A payroll penalty appears without a cause** - prevention: deadline, shortfall and penalty rule before the night; recovery: receipt separates wages, premium and penalty.
- **Trust risk: a wage estimate is trusted as settled payroll** - prevention: estimates visually distinct and labelled; recovery: receipt reconciles to the ledger.
- **A candidate shown as available cannot be hired** - prevention: card shows slot and cash checks and disables Hire with a reason; recovery: link to the fix.
- **"No resignation date" reads as "no risk"** - prevention: keep band and reasons visible; recovery: performance panel lists what raises the band.

## Emotional experience and pacing

- **Before:** responsible ownership - these are people, and the season is about to get busy.
- **During:** watchful attention as the peak band approaches and the crew fills; decision surfaces at level 1.
- **After:** relief when payroll posts clean; a small sting at a resignation, softened by a clear reason.
- **Peak and ending:** the peak is the first fully staffed peak day that clears its queue; the ending is the recap showing what timing was worth. Remove grind and guilt: no warning-less penalty.

## Juice and feedback moments

- **Hire confirmed** (level 2): the candidate card folds into a crew row and a ramp chip appears; reduced motion: static row; sound: short welcoming note, opt-in.
- **Payroll settled** (level 3 at a milestone, else 2): pay lines settle and the deadline ring empties to a check; reduced motion: final lines; sound: soft ledger click, opt-in.
- **Peak covered** (level 3): the peak band fills with crew chips and the coverage bar settles full; reduced motion: final bar; sound: warm chime, opt-in.
- **Resignation notice** (level 2): amber card with worker, reason and wages owed; reduced motion: static; sound: one low note, opt-in.

## Open questions

- Do students understand an onboarding ramp as reduced output rather than absence, or does it need a different metaphor?
- Is peak surge pricing a fair lesson in market timing, or does it teach waiting as always correct?
- Should the seven-day payroll deadline count down from day one or only when close?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The Season strip shows the next peak and headcount vs demand before any hire.
- [ ] A hire preview states wage, surge, ramp length, first productive day and cash after.
- [ ] A ramp shows days remaining and a completion date the planner uses.
- [ ] The payroll card shows owed, cash, days to deadline and the late consequence.
- [ ] Wages and comp premiums are separate lines on preview and receipt.
- [ ] A resignation names the reason and accrued wages still payable.
- [ ] The emergency card separates covered from uncovered loss and shows the bond.
- [ ] No raw tool name, JSON or worker id is a primary label.
- [ ] Shift, start date, payroll amount and bond are bounded, unit-labelled and defaulted.
- [ ] The desk and hire preview render at 360 px without overflow and pass axe clean.
- [ ] A test names the behaviour: a peak-week hire shows surge in preview and receipt, and a partial payroll keeps the remainder on the card.

## Core dependencies (out of scope)

- Surge multipliers, ramp length, morale thresholds, resignation rolls, comp premium math and penalties are engine calibration; the UI never recomputes them.
- Whether a Night caller triggers the emergency resolver is an engine question; show "no live trigger" if it cannot.
- If no projected resignation date is published, show the band and "no date estimate" rather than inventing one.
- Payroll obligations, bond accounting and the seven-day deadline are engine authority.
