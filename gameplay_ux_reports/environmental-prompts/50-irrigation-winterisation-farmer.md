# Irrigation winterisation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/50-irrigation-winterisation-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Water desk has a "Frost watch & winterisation" card with tonight's °C, a freeze-risk badge, an absolute "Winterise by day N" deadline, a count of systems not winterised, per-system status rows with due day and days left, a burst-repair estimate and a winterisation checklist with a done count and a repair window (`src/_astro/src/components/game/water-desk.tsx:1160-1277`). The Equipment desk repeats the deadline, low, freeze risk and burst estimate (`src/_astro/src/components/game/equipment-desk.tsx:1077-1119`), and the server publishes the whole winterisation slice (`src/_elysia/app/src/protocol.ts:2332-2341`). Missing are the close-out deal: a named pivot picker with a bounded service date, a statement of exactly what the service changes and does not change, a status before → after receipt that stays open, a cold-snap alert with uncertainty and exposure, and a recap comparing close-out timing with repair spend.

## What the prompt asks for

- System presence, winterisation status and deadline on the Water desk.
- A visible countdown with warnings at 7 and 2 days, enforced rather than merely mentioned.
- A close-out action that states exactly what it changes and, when the engine does not winterise, says so.
- A cold-snap forecast with uncertainty and the system's exposure named.
- A burst pipe charged with an itemized repair and a visible recovery state.
- A recap comparing close-out timing with repair cost.
- A system card with status chips (open, serviced, not winterised, burst) and last change day.
- A close-out card with service cost, status it will produce and an explicit "does not change" line.
- A service dialog with a pivot picker (name, acres, status) and a date bounded to the open window, today as default, cost read-only with currency.
- A receipt that stays in the dialog with status before → after, deadline after booking and a Done action.
- Accessibility: words + icons, countdown as text, money with tabular figures, 360 px stacking, 44 px buttons, axe-clean.

## Current UX support

Legend: yes = dedicated player-facing surface; partial = reachable through a generic card or form; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| System presence + winterisation status | partial | partial | partial | Winter rows show raw id + status badge; no named system card (`water-desk.tsx:1184-1213`) |
| Deadline day | yes | partial | partial | "Winterise by day N" on both desks (`water-desk.tsx:1171-1175`; `equipment-desk.tsx:1090-1092`) |
| Day countdown with 7/2-day warnings | no | no | no | Only days-left on individual rows, no countdown card (`water-desk.tsx:1201-1210`) |
| Close-out action | no | partial | no | No service verb on the card; generic water operations only (`action-fields.ts:185-198`) |
| "Does not winterise" honesty | no | no | no | No status-change statement anywhere in the client |
| Cold snap with uncertainty | no | no | no | Tonight °C and forecast °C shown as point values (`water-desk.tsx:1162-1170`) |
| Burst repair estimate | yes | partial | partial | "Burst repair estimate" and repair-window cost (`water-desk.tsx:1215-1218`, `:1265-1275`) |
| Itemized burst receipt | no | no | no | No repair dialog or receipt (`action-dialog.tsx:1043-1082`) |
| Winterisation checklist | yes | no | no | Done/total gauge with per-row done/not done (`water-desk.tsx:1220-1264`) |
| Pivot picker with name/acres/status | no | partial | no | Generic entity options append ids (`entity-options.ts:154`, `:450`) |
| Bounded service date | no | partial | no | No booking form for winterisation |
| In-dialog receipt with status before/after | no | no | no | No service receipt exists |
| Recap timing comparison | no | no | no | Irrigation recap shows cost/kWh, not close-out timing (`season-recap.ts:546-558`, `:957-960`) |
| Empty state | partial | no | no | "No frost or winterisation rows reported." (`water-desk.tsx:1184-1187`) |

## Gaps

- **No countdown.** The deadline is an absolute day; warnings at 7 and 2 days cannot fire because no countdown exists (`water-desk.tsx:1171-1175`).
- **No close-out verb.** The card reports status but offers no service action, so the player cannot act from the moment of learning (`water-desk.tsx:1160-1277`).
- **No status-change honesty.** The prompt's key teaching point — a service may not change winterisation status — has no copy or receipt line.
- **Point temperatures.** Tonight and forecast °C have no uncertainty band (`water-desk.tsx:1162-1170`).
- **No burst receipt.** The repair estimate is shown but no itemized charge or recovery state follows (`water-desk.tsx:1215-1218`).
- **Checklist is field-derived.** `winterisationChecklist(context.fields)` reads field rows, not a pivot service record, so "done" may not mean the system is winterised (`water-desk.tsx:462-463`, `:1220-1264`).
- **Raw ids.** Winter rows print `row.id` in monospace (`water-desk.tsx:1195`).
- **No recap lesson.** Timing vs repair spend is never compared (`season-recap.ts:546-558`).

## Proposed UX

- **Winterisation tab on the Water desk** (reuse the existing card, not a new desk). Keep status rows, deadline, burst estimate and checklist; turn the deadline into a large day count with a progress bar, a window label (open / closing / passed) and one sentence on what happens if it passes. Add 7- and 2-day warnings from the same count (`water-desk.tsx:1160-1277`).
- **System card.** Named pivot with status chip (open / serviced / not winterised / burst), last-change day and an honest "Status unavailable - the engine has not published it" state instead of a reassuring green chip (`game-ui.tsx:213`).
- **Close-out flow through the action dialog.** Reuse the **action dialog** with a pivot picker (name, acres, status), a service date bounded to the open window with today as default, and cost as a read-only money field. The Review block repeats cost, exact status change, what it does not change and days to the freeze (`action-dialog.tsx:115`, `:476-506`).
- **Receipt stage.** Keep pivot, cost, status before → after (including "still not winterised" when true), deadline after booking and a "Back to the desk" action; the dialog stays until dismissed (`action-dialog.tsx:1043-1082`).
- **Cold-snap alert.** On the Weather strip, show the forecast low as a band with uncertainty and name the exposed system; keep the freeze-risk badge from the equipment banner (`weather-strip.tsx:43-68`; `equipment-desk.tsx:1099-1101`).
- **Repair card.** Burst date, pipe/pivot, itemized cost and recovery state, opened from the journal.
- **Season recap.** Add an irrigation panel comparing close-out timing, burst events and repair spend (`season-recap.ts:546-558`, `:957-960`).
- **Empty state.** "No irrigation system on this farm. Winterisation appears when a pivot is installed."
- **Reused building blocks:** the **action dialog** stages service cost, status change and the stay-open receipt (`action-dialog.tsx:115`, `:1043-1082`); the **schema-driven form** bounds the service date to the window with a unit-labelled read-only cost (`schema-form.tsx:441-455`); **entity pickers** name pivots with acres and status (`entity-options.ts:124-125`, `:127-136`); the **crew panel** shows technician and hours; the **plan queue** flags an after-deadline booking; the **weather strip** carries the cold-snap band (`weather-strip.tsx:43-68`); the **journal/inbox** keeps the ticket; the **season recap** hosts the timing comparison (`season-recap.ts:546-558`).

## Data and server needs

- A winterisation status per pivot with last-change day and a service record; the slice currently publishes dueCount, deadlineDay, burstCostEstimateCents, forecastMinC, freezeRiskTonight, basis, settlementInput and projectedFields (`protocol.ts:2332-2341`).
- A close-out quote with cost, exact status change and an explicit no-change list when the service does not winterise.
- A countdown with 7- and 2-day warning thresholds derived from the published deadline.
- A burst repair ticket with itemized cost and recovery state.
- Cold-snap forecast as a band with uncertainty.
- Redaction/privacy: technician identities stay behind the crew panel; show pivot name, acres and status, not raw ids (`water-desk.tsx:1195`).

## Accessibility

- Keyboard path: Water desk → Winterisation tab → deadline → service card → Confirm, with focus trapped in the dialog and returned to the card; shared dialog handles Escape before the cost posts (`action-dialog.tsx:264-285`).
- Status uses words and icons as well as colour; countdown is a number and text, not only a bar; money uses tabular figures, temperatures °C, days plain integers.
- Reduced motion: countdown ticks without animation, burst card has no shake.
- Plain copy: winterisation = draining and protecting the system before freezing weather; burst pipe = water freezing and splitting the pipe.
- At 360 px the tab stacks countdown, system card and service card with no horizontal overflow; confirm/cancel at least 44 px; axe serious/critical clean with the dialog open.

## Player mental model and learnability

- **Prerequisites:** water expands when it freezes and pipes can split.
- **Likely misconception:** any service visit protects the system. The close-out card states exactly what the service changes, so the player learns to read the status, not the verb.
- **First success:** getting the system to a protected status before the first hard freeze.
- **Teaching order:** system presence → status → deadline → cold snap → burst → repair → recap.
- **Safe practice:** a mild first winter with a discounted repair and a previewed, cancelable service.

## Usability risks

- **Service assumed to winterise** - prevention: card states exact status change and what it does not do; recovery: status chip stays visible after the action.
- **Deadline missed silently** - prevention: countdown on the desk warns at 7 and 2 days; recovery: burst and repair make the consequence explicit.
- **Repair cost a surprise** - prevention: repair card itemizes it and recap compares it with a timely close-out; recovery: journal keeps the ticket.
- **Trust risk: forecast and burst risk are estimates** - prevention: uncertainty labels and an honest unavailable risk; recovery: the morning settlement.
- **Service commits with deadline as the only hint** - prevention: confirm repeats deadline and exposure; recovery: work order reschedulable from the queue.
- **Missing status chip reads as "fine"** - prevention: "Status unavailable - the engine has not published it"; recovery: last change day and journal.
- **Service booked after the deadline disabled with no reason** - prevention: "outside the open window - nearest earlier slot day N" on the date field; recovery: queue offers the earlier slot.

## Emotional experience and pacing

- **Before:** seasonal calm with an eye on the sky.
- **During:** small, satisfying competence while closing out; a knot if the deadline is close.
- **After:** relief when the freeze passes protected, or a rueful, fair sting when the burst lands.
- **Peak and ending:** first hard freeze with the status chip protected; the recap's cost comparison. Remove the feeling that the deadline was a trick — it is visible from the start.

## Juice and feedback moments

- **Status becomes protected** (level 2): chip flips with a small stamp and deadline bar dims; reduced motion: final chip; sound: one valve closure, opt-in.
- **Cold snap arrives** (level 2): alert settles on the actual low and card shows protected/exposed; reduced motion: final card; sound: cold wind note, opt-in.
- **Burst repaired** (level 3): ticket settles its total and status returns to working; reduced motion: final ticket; sound: one wrench clink, opt-in.

## Open questions

- Should the deadline be a hard day or a weather-triggered one?
- Is repair cost clearer as an absolute figure or as a multiple of close-out cost?
- What should the player see when the engine's service action cannot winterise — a blocked path or an alternative action?

## Acceptance criteria

- [ ] A student can complete the core task without JSON, raw ids or tool names.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] System presence, status and deadline are visible on the Water desk.
- [ ] Close-out action states exactly what it changes and what it does not.
- [ ] Freeze forecast shows uncertainty and the system's exposure is named.
- [ ] A burst pipe is charged with an itemized repair and recovery state is visible.
- [ ] The recap compares close-out timing with repair spend.
- [ ] Unpublished status or risk shows an honest unavailable state.
- [ ] Pivot is a named picker and service date is bounded to the window with today as default.
- [ ] Confirm step shows cost, exact status change and what it does not change.
- [ ] Service receipt stays in the dialog with status before → after and deadline after booking.
- [ ] Countdown, temperatures and money carry units and read as text; 360 px tab has no overflow.
- [ ] A test names the deadline warnings at 7 and 2 days.

## Core dependencies (out of scope)

- Winterisation deadline, status, burst outcome and repair cost are engine systems; the UI displays them.
- Cold-snap generation and freeze trigger remain engine weather authority.
- The pivot service action and what it changes are engine authority; the UI must not promise more than it records.
- Publishing a countdown, a status-change statement and an itemized repair ticket is engine/observation work.
