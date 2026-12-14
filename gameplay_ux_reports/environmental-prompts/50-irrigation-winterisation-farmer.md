# Irrigation winterisation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/50-irrigation-winterisation-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Water desk already gathers the deadline day, freeze forecast, due count, checklist and burst estimate into one frost card, but there is no deadline countdown bar, no Guided Farm close-out action that says what it changes, no itemized repair ticket and no recap comparison.

## What the prompt asks for

- A system card: whether irrigation exists, its winterisation status and the last change day.
- A deadline countdown with a progress bar, a window label (open, closing, passed) and one sentence on the consequence.
- A close-out action card with its cost, the status it will produce and an explicit line for what it will not do.
- A cold snap alert with the forecast's uncertainty and the system's exposure ("not winterised: burst risk").
- An itemized burst repair card with the pipe or pivot, the cost and the recovery state after repair.
- Warnings at seven and two days, a freeze forecast while unprotected, and a burst with repair pending.
- A season recap irrigation panel comparing close-out timing with repair spend.
- An honest empty state when no irrigation system exists.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| System presence and status | partial | partial | partial | `water-desk.tsx:916-946` lists winter rows with status and days left; `water-plan.ts:366-434` derives them from records |
| Deadline day | yes | partial | partial | `water-desk.tsx:903-907` prints `Winterise by day N`; per-row `due day` at 934-941 |
| Countdown and window state | partial | partial | no | Rows carry `days left` (`water-desk.tsx:937-940`), but no aggregate countdown, bar or open/closing/passed label |
| Close-out action stating its effect | no | partial | no | `winterise_irrigation` exists only in the tool registry (`field-work.ts:492`; `registry-work-orders.ts:2276-2430`); no `action-catalog.ts` entry |
| Cold snap forecast and exposure | partial | partial | partial | Tonight's low and a `freeze risk` badge at `water-desk.tsx:893-899`; the forecast's uncertainty is not shown |
| Burst detection and repair | partial | partial | partial | Burst banner with a repair button if an action exists (`water-desk.tsx:466-482`); estimate at 947-951 and repair window at 997-1008 |
| Itemized repair ticket | no | partial | partial | `burstCostEstimateCents` is one number; no parts/labour lines or post-repair status |
| Recap timing vs repair spend | no | no | no | The recap has money/score/decisions only (`season-recap.ts:19-40`) |
| Empty state | partial | partial | partial | `No frost or winterisation rows reported` (`water-desk.tsx:916-919`), with no link to install irrigation |

Legend: yes = a dedicated, labelled surface exists for this mode; partial = the value exists but is raw, buried or unlabelled; no = absent from the mode.

## Gaps

- The deadline is a day number, not a countdown: no days remaining, no progress bar, no `open / closing / passed` window label (`water-desk.tsx:903-907`).
- The consequence sentence is missing: the card never says in one line what passing the deadline means.
- Freeze exposure is a badge, not a named state on the system: `freeze risk` appears without `not winterised: burst risk` (`water-desk.tsx:897-899`).
- The forecast is a single `forecastMinC`; its uncertainty is invisible even though the prompt and the engine treat it as a forecast (`observe-views.ts:2243-2337`).
- No Guided Farm close-out action exists: `winterise_irrigation` is not in `action-catalog.ts`, so the player must find it in the Manual tool browser (`field-work.ts:492`).
- The card cannot promise what the service will change because it does not read a status-after value; the prompt's honesty requirement is unmet.
- The burst area shows an estimate and a repair window, but no itemized ticket, no pivot or pipe identity and no recovery state after repair (`water-desk.tsx:947-951, 997-1008`).
- There is no glossary entry for winterisation or burst pipe; environment terms cover holding windows and setbacks instead (`glossary.ts:394-431`).
- The power panel shows a `winter diesel` badge on assets (`power-panel.tsx:100-102`), but that machine-level protection is not connected to the irrigation card.
- The season recap has no irrigation panel, so the timing lesson never lands (`season-recap.ts:19-40`).
- Alerts already carry `winterisation:<field>` with an enabling tool (`observe-alerts.ts:1203-1207`), but the desk shows them as generic rows rather than a deadline story.

## Proposed UX

- **Winterisation card** at the top of the Water desk's frost section: one row per system with a status chip (`Open / Serviced / Not winterised / Burst`), the last change day, and an exposure sentence: `Not winterised · burst risk in a hard freeze`.
- **Deadline countdown**: `12 days to winterise` in large tabular figures over a thin progress bar from the day it opened to the deadline, with a window chip `Open / Closing / Passed` and one sentence: "Past the deadline a freeze can split the pipe and post a repair bill."
- **Cold snap row**: `Low -4 °C in 3 days · forecast (may change)` with the uncertainty stated in words, plus `Exposed: North pivot` or `Protected: all systems`.
- **Close-out card**: the winterise action with its cost, the status it will produce (`Not winterised -> Protected`), and a line `This does not repair a burst pipe` when true. If the engine's service action cannot winterise, the card says so plainly and points to the real path.
- **Repair card** after a burst: pivot or pipe id, the burst date, itemized parts/labour/total, downtime, and `After repair: working, not winterised` so recovery is visible.
- **Checklist** one layer down: done/total gauge and each item, never competing with the deadline.
- **Recap panel**: close-out cost at the deadline, late close-out, repair spend and one sentence on the cheapest path.

Primary flow: Water desk -> deadline card -> cold snap row -> close-out -> preview status change and cost -> confirm -> status chip updates -> if a burst lands, repair card -> ticket -> recap.

## Data and server needs

- The infrastructure projection already carries `deadlineDay`, `dueCount`, `forecastMinC`, `burstCostEstimateCents` and `freezeRiskTonight` (`water-desk.tsx:350-356`); add `daysRemaining`, per-system `statusBefore/statusAfter`, `lastChangedDay` and a forecast confidence label from the engine projection (`observe-views.ts:2330-2345`).
- An action-catalog entry for `winterise_irrigation` with field target and property keys, mirroring the registry tool (`field-work.ts:492`).
- An itemized repair projection: pivot/pipe id, parts, labour, total, downtime and post-repair status from `water-rights.ts:954-1030` and the repair handler.
- Recap rows comparing close-out timing with repair spend (`season-recap.ts:42-51`).
- If burst risk cannot be computed for a system, the alert keeps the forecast and says so rather than filling a number.

## Accessibility

- Keyboard path: Water desk -> winterisation card -> deadline -> close-out -> confirm, with focus restored to the system row.
- Status uses words and icons as well as colour; the countdown is a number, not only a bar.
- Money uses the farm currency with tabular figures; temperatures use °C; days are plain integers.
- Reduced motion: the countdown ticks without animation and the burst card has no shake.
- The burst banner is a `role="alert"` region with a calm sentence, not a flashing colour block (`water-desk.tsx:466-470`).

## Player mental model and learnability

- **Prerequisites:** water expands when it freezes and pipes can split; irrigation is a system with a season-end chore.
- **Likely misconception:** "Any service visit protects the system" - the close-out card states exactly what the service changes so the player learns to read status, not the verb.
- **First success:** getting the system to a protected status before the first hard freeze.
- **Teaching order:** system presence -> status -> deadline -> cold snap -> burst -> repair -> recap.
- **Safe practice:** practice mode, a mild first winter and a discounted repair.

## Usability risks

- **The service is assumed to winterise** - prevention: the card states the exact status change and what it does not do; recovery: the status chip stays visible after the action.
- **The deadline is missed silently** - prevention: the countdown sits on the desk and warns at seven and two days; recovery: the burst and repair make the consequence explicit.
- **The repair cost is a surprise** - prevention: the repair card itemizes it and the recap compares it with a timely close-out; recovery: the journal keeps the ticket.
- **Forecast and burst risk look certain** - prevention: uncertainty labels on both and an explicit unavailable state; recovery: the recap uses settled repair spend.

## Emotional experience and pacing

- **Before:** seasonal calm with an eye on the sky.
- **During:** small, satisfying competence while closing out, or a knot of tension as the deadline closes.
- **After:** relief when the freeze passes protected, or a rueful, fair sting when the burst lands.
- **Peak and ending:** the peak is the first hard freeze with the chip protected; the ending is the recap's cost comparison. Remove the feeling that the deadline was a trick - it is visible from the start.

## Juice and feedback moments

- **Status becomes protected** (level 2): the status chip flips with a small stamp and the deadline bar dims; reduced motion: final chip; sound: one valve closure, opt-in.
- **Cold snap arrives** (level 2): the alert settles on the actual low and the system row reads protected or exposed; reduced motion: final row; sound: a cold wind note, opt-in.
- **Burst repaired** (level 3, milestone): the ticket settles its total and the status returns to working; reduced motion: final ticket; sound: one wrench clink, opt-in.

## Open questions

- Should the deadline be a hard day or a weather-triggered one?
- Is the repair cost more teachable as an absolute figure or as a multiple of the close-out cost?
- When the engine's service action cannot winterise, should the player see a blocked path or an alternative action?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The system's presence, winterisation status and deadline are visible on the Water desk.
- [ ] The close-out action states exactly what it changes and what it does not.
- [ ] A freeze forecast shows its uncertainty and the system's exposure is named.
- [ ] A burst pipe is charged with an itemized repair and the recovery state is visible.
- [ ] The recap compares close-out timing with repair spend.
- [ ] Any status or risk the engine does not publish shows an honest unavailable state.

## Core dependencies (out of scope)

- The winterisation deadline, status, burst outcome and repair cost are engine systems (`water-rights.ts`); the UI displays them.
- Cold snap generation and the freeze trigger remain engine weather authority.
- The pivot service action and what it changes are engine authority; the UI must not promise more than it records.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The deadline is a day number, not a countdown: no days remaining, no progress bar, no `open / closing / passed` window label (`water-desk.tsx:903-907`).
  - The consequence sentence is missing: the card never says in one line what passing the deadline means.
  - Freeze exposure is a badge, not a named state on the system: `freeze risk` appears without `not winterised: burst risk` (`water-desk.tsx:897-899`).
  - The forecast is a single `forecastMinC`; its uncertainty is invisible even though the prompt and the engine treat it as a forecast (`observe-views.ts:2243-2337`).
  - No Guided Farm close-out action exists: `winterise_irrigation` is not in `action-catalog.ts`, so the player must find it in the Manual tool browser (`field-work.ts:492`).
  - The card cannot promise what the service will change because it does not read a status-after value; the prompt's honesty requirement is unmet.
  - The burst area shows an estimate and a repair window, but no itemized ticket, no pivot or pipe identity and no recovery state after repair (`water-desk.tsx:947-951, 997-1008`).
  - There is no glossary entry for winterisation or burst pipe; environment terms cover holding windows and setbacks instead (`glossary.ts:394-431`).
  - The power panel shows a `winter diesel` badge on assets (`power-panel.tsx:100-102`), but that machine-level protection is not connected to the irrigation card.
  - The season recap has no irrigation panel, so the timing lesson never lands (`season-recap.ts:19-40`).
  - Alerts already carry `winterisation:<field>` with an enabling tool (`observe-alerts.ts:1203-1207`), but the desk shows them as generic rows rather than a deadline story.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
