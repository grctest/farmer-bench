# Flood waterlogging - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/06-flood-waterlogging-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Field environment board publishes pond depth (`pondedMm`, with a `pondedModelled` flag), a drainage-retained fraction and basis, trafficability with a plain reason, and spray/work-window status per field (`src/_astro/src/components/game/field-desk.tsx:1034-1064,1126-1188,1258-1269,1296-1309`). The Disaster desk has an event card with kind, severity, days active/remaining, affected systems, deadline, crew cost, loss per day and taken/remaining playbook actions (`src/_astro/src/components/game/disaster-desk.tsx:68-156`), and there are curated specialist actions for responding to an incident and protecting flood assets (`src/_astro/src/game/action-catalog.ts:1549-1567`). What is missing is the decision itself: no drain-rate/reopen estimate, no queue of blocked work orders, no replant-vs-write-off comparison, and no per-field receipt. The Disaster desk's response recap is explicitly advisory — a score out of 100 that "never mints cash and never erases an unmitigated loss" (`src/_astro/src/components/game/disaster-desk.tsx:158-224`) — so the prompt's costed choice has nowhere to happen.

## What the prompt asks for

- Pond depth, days ponded, tile capacity and trafficability with the reason a field is blocked.
- Prolonged rain visibly closing fields and pausing work orders, with the wait on the queue.
- Tile drainage lowering water and reopening the field, with an estimated reopen day.
- A flood incident card with real response options whose effects and costs are visible.
- Replant vs write-off compared with seed, labour, window and expected stand side by side.
- A costed preview and an in-dialog receipt for whichever path is confirmed.
- Plain warnings for depth above tolerance, blocked orders and overnight escalation.
- Season recap comparing drainage cost, replant cost and write-off loss.
- Manual field/drainage/emergency forms and an AI cockpit view of calls and rejections.
- Accessibility: filled gauge plus mm, icon + text states, 360 px stacked columns, 44 px targets, axe clean.

## Current UX support

Legend: yes = dedicated labelled surface; partial = reachable via a generic card/form/log; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Pond depth and days ponded | partial | partial | partial | `src/_astro/src/components/game/field-desk.tsx:1101-1103,1137-1142,1258-1262` shows depth and a `Modelled`/`Recorded` tag, but no days underwater or depth history. |
| Trafficability reason | partial | partial | partial | `field-desk.tsx:1179-1184,1223-1231,1296-1300` shows not-trafficable badge plus reason text; crop chips say "blocked until dry" (`src/_astro/src/game/crop-plan.ts:101-111`). |
| Drainage capacity / drained mm per day | partial | partial | partial | Drainage retention fraction and basis only (`src/_astro/src/components/game/field-desk.tsx:1088,1143-1148,1263-1269`); drainage records listed in `src/_astro/src/components/game/water-desk.tsx:1911-1931`. No capacity or daily rate. |
| Expected reopen day (estimate) | no | no | no | No reopen projection in any frontend view; "blocked until dry" has no day (`src/_astro/src/game/crop-plan.ts:101-111`). |
| Work queue showing blocked orders | partial | partial | partial | Plan tray is a chore list (`src/_astro/src/components/game/plan-tray.tsx`); work orders desk exists (`src/_astro/src/components/game/work-orders-desk.tsx`) but no water dependency line. |
| Flood incident card | partial | partial | partial | `src/_astro/src/components/game/disaster-desk.tsx:68-156` shows kind/severity/deadline/cost/loss and taken/remaining actions; no affected field list with per-field depth. |
| Playbook options with effects and costs | partial | partial | partial | `src/_astro/src/game/action-catalog.ts:1549-1567` exposes `respond-incident` and `protect-flood-assets` with cost at engine authority; `disaster-desk.tsx:211-212` lists action names only. |
| Replant vs write-off comparison | no | no | no | No dialog compares these paths; the stand card's Replant opens the plant form, which cannot send `replant` (`src/_astro/src/components/game/field-stand-card.tsx`, `src/_astro/src/game/action-fields.ts:315-323`). |
| Costed preview before confirm | partial | partial | partial | Action dialog preview stage (`src/_astro/src/components/game/action-dialog.tsx:477-524`); `settlementPreview` renders generic cost lines (`src/_astro/src/game/settlement-preview.ts`, `src/_elysia/app/src/sessions/preview-details.ts:20-64`). |
| In-dialog receipt | partial | partial | partial | `src/_astro/src/components/game/action-dialog.tsx:1043-1102` keeps a receipt with `Do another`, but no pond depth / expected stand / loss line. |
| Warnings with field and number | partial | partial | partial | Ponding depth and reason are shown (`field-desk.tsx:1258-1262,1296-1300`); no tolerance band, escalation or blocked-order count. |
| Season flood panel | no | no | no | `src/_astro/src/game/season-recap.ts:393-452` reports farm rain, gap, regime and dome only; no ponded days, replant outcomes or drainage spend comparison. |
| Named fields and units | no | partial | partial | `field-desk.tsx:1219` uses monospace id; `FieldTile.label` falls back to id (`src/_astro/src/game/view-model.ts:212-214`); mm/currency are shown with tabular figures. |
| 360 px / 44 px / axe | partial | n/a | n/a | Cards wrap with `md:grid-cols-2` (`field-desk.tsx:1211`); buttons are 24-36 px (`src/_astro/src/components/ui/button.tsx:21-31`). |

## Gaps

- **No days underwater or crop tolerance.** `fieldEnvironmentRows` keeps only a depth and a modelled flag (`src/_astro/src/components/game/field-desk.tsx:1101-1103,1137-1142`); there is no stage tolerance band or "drowning risk rising" line.
- **Drainage shows retention, not rate.** Basis and fraction are rendered (`field-desk.tsx:1263-1269`), but no drained mm/day, tile capacity or reopen estimate reaches the UI.
- **The queue does not show the wait.** The weather strip's work-window verdicts are "Today only" (`src/_astro/src/components/game/weather-strip.tsx:163-169`), and `crop-plan.ts:101-111` says "blocked until dry" with no next step, so a blocked order has no visible cost of waiting.
- **Incident response is advisory, not a choice.** `ResponseRecap` reports a score /100 and explicitly denies cash or loss removal (`src/_astro/src/components/game/disaster-desk.tsx:158-224`); it cannot carry a replant/write-off decision.
- **Replant is a dead end.** The stand card's Replant opens the plant form without the `replant` argument the engine requires; the form has no such control (`src/_astro/src/game/action-fields.ts:315-323`). No write-off verb exists in the action catalog.
- **No season reconciliation.** `season-recap.ts:393-452` never mentions ponding, drainage spend or write-off loss; `inputRows` lists settled irrigation only (`:546-559`).
- **Unpublished values are inconsistently handled.** `NotPublished` exists (`src/_astro/src/components/common/game-ui.tsx:209-219`), and the Disaster desk uses it for recovery (`disaster-desk.tsx:139-146`), but a missing reopen estimate has no state anywhere.
- **Raw tool names in player copy.** Disaster cards print `source.enablingTool` and `view.enablingTool` verbatim (`src/_astro/src/components/game/disaster-desk.tsx:59,240,280`).

## Proposed UX

- **Put a Water section on the Field desk, reusing the environment board.** Extend each field block with `Ponded 34 mm · 4 days · not trafficable: 34 mm standing water`, a filled gauge with the mm number, a drainage card (`not tiled` / `tiles · drained 18 mm/day`) and a tolerance chip with icon + word. No new desk.
- **Blocked-order strip in the plan queue.** When a work order is blocked by water, keep the row visible with `Blocked: field ponded · reopen est. 3 days` and "what waits" beneath it. If no estimate is published, say `reopen estimate unavailable`, never a blank that implies now.
- **Flood incident card in the Disaster desk.** Add the affected field names with their depths beside the existing kind/severity/deadline/crew cost/loss per day, and list playbook actions as sentences with their previewed effect, not just names (`src/_astro/src/components/game/disaster-desk.tsx:211-212`).
- **Replant-or-write-off dialog from the incident card.** Two columns, neither preselected: *Replant* (seed rate stepper in seeds/ac defaulted to the original, labour, fuel, new window, expected stand) and *Write off* (insurance checkbox, loss, freed field). A comparison sentence above them, no recommended button. Before Confirm show cost, window and expected stand/loss; Confirm ends in an in-dialog receipt with pond depth at decision, cost, expected stand or loss and the field's next state, plus `Plan the drainage` as the follow-up.
- **Drainage work order** as the existing action dialog with field and crew pickers and a drain-rate preview; it reopens the field and flips the blocked chip to queued.
- **Season flood panel** in the recap: ponded days per field, drainage spend, replant outcomes and write-off loss, with the comparison stated.
- **Empty state:** `No flooding this season. Low fields without drainage are the first to watch.` linking to the drainage view.
- **Primary flow:** Field desk → Water section → notice blocked order → open incident → compare paths → confirm → read receipt → see field reopen → review recap.
- **Reused building blocks and mode treatment:** the Field environment board for ponding/drainage, the plan queue for blocked work orders, the crew panel for machine/operator, the Disaster desk event card for the incident, the existing action dialog for drainage and replant with schema-driven entity pickers, `NotPublished` for a missing reopen estimate, the journal/inbox for the settled line, Records for incident history and the season recap for the flood panel. Guided Farm gets the comparison at level 2 (level 3 only for a genuine reopen); Manual exposes field/drainage/emergency work-order forms at level 1; the AI cockpit shows the field, drainage and incident calls with returned state changes and rejected codes in its log (`src/_astro/src/components/ai/live-output.tsx:71-99`) at level 0-1. Suggestions may offer the drainage task but never replant automatically.

## Data and server needs

- Project `pondedDays`, crop tolerance band, tile capacity, `drainedMmPerDay` and `reopenEstimate` (with range and `published` status) into the field observation; `fieldEnvironmentRows` already reads the ponding and retention keys (`src/_astro/src/components/game/field-desk.tsx:1066-1188`).
- Give blocked work orders a water-dependency reason and an ordered position in the plan queue; do not fabricate future-day verdicts — the weather surface states none are published (`src/_astro/src/components/game/weather-strip.tsx:163-169`).
- Expose a replayable flood incident with affected field ids/names and per-field depth so the Disaster desk can list fields (`src/_elysia/app/src/sessions/observation.ts:17-77` assembles the observation).
- Add a write-off action and a replant argument to the curated action set so both paths can settle and be receipted (`src/_astro/src/game/action-catalog.ts:1549-1567`; `src/_astro/src/game/action-fields.ts:315-323`).
- Add ponding/drainage/replant/write-off rows to the season recap (`src/_astro/src/game/season-recap.ts:393-452`).
- Keep seed redaction (`src/_elysia/app/src/sessions/preview-details.ts:8,30`) and publish display names so field/machine/operator labels are not raw ids.

## Accessibility

- Keyboard path: Field desk → Water section → incident → decision dialog → confirm → receipt; the dialog focuses the first field and restores focus on close (`src/_astro/src/components/game/action-dialog.tsx:282-285`; `src/_astro/src/hooks/use-focus-trap.ts:54-57`).
- Water depth uses a filled gauge plus the mm number in the accessible name; "ponded"/"trafficable" carry text and icon, never colour alone.
- Costs in farm currency with tabular figures; reopen days marked `est.` or `unavailable`.
- Reduced motion: the pond drains instantly with a one-frame flash; no flashing incident card (`src/_astro/src/styles/global.css:216-218,263-264`).
- 360 px: replant/write-off columns stack with the comparison above; sticky footer with 44 px targets — current buttons are 24-36 px (`src/_astro/src/components/ui/button.tsx:21-31`).
- Axe serious/critical clean with the incident and decision dialog open; scan the `<progress>` gauges, raw-id names and checkbox labels.
- Plain copy: add Flooding, Waterlogging and Tile drainage to the glossary — it has Flood window, Ditch and Culvert (`src/_astro/src/game/glossary.ts:324-335,498-511`) but none of these.

## Player mental model and learnability

- **Prerequisites:** water pools in low ground, drains move it, crops can drown.
- **Likely misconception:** a pond disappears when rain stops. Keep depth after the sun returns and show the tile rate as the reason it falls.
- **First success:** watching a ponded field reopen after a drainage task and a blocked order resume.
- **Teaching order:** depth → trafficability → drainage rate → incident playbook → replant/write-off → recap.
- **Safe practice:** Practice mode; the first flood is small, replant is previewed and write-off can be undone before confirmation.

## Usability risks

- **Replant chosen reflexively** - prevention: show both columns with expected stand and cost; recovery: the recap compares paths. Today no comparison exists.
- **The reopen estimate read as a promise** - prevention: label it an estimate with a range and show the actual reopen day later; recovery: the drainage card records it.
- **The write-off loss buried** - prevention: show the loss and what is freed in its column; recovery: the journal keeps the record.
- **Trust risk: depth looks exact while reopen is a model** - prevention: tag depth settled/modelled — the board already has a `pondedModelled` flag (`src/_astro/src/components/game/field-desk.tsx:1138-1142`) — and state an unavailable estimate in words; recovery: the receipt uses settled depth at decision.
- **A disabled Replant with an invisible reason** - prevention: while ponded, keep the button visible with `still ponded - reopen est. 3 days`; recovery: offer the drainage work order.
- **A missing reopen estimate read as "today"** - prevention: `reopen estimate unavailable`, never a blank; recovery: keep the drained rate visible.

## Emotional experience and pacing

- **Before:** dread at standing water, calmed by having a plan.
- **During:** focus comparing drainage, replant and write-off.
- **After:** relief when the field reopens, or resolve when write-off is the honest call.
- **Peak and ending:** the reopen day is the peak; the recap flood panel is the ending. Remove panic: no flashing water, no automatic replant.

## Juice and feedback moments

- **Field reopens** (level 2): the gauge drains over one eased animation and the blocked chip flips to queued; reduced motion: final gauge and chip; sound: soft drain gurgle, opt-in.
- **Replant completes** (level 3, earned): the stand meter fills and the thumbnail greens; reduced motion: final meter; sound: one engine pass, opt-in.
- **Incident resolves** (level 2): the card folds to a resolved stamp with final loss; reduced motion: static stamp; sound: one low note, opt-in.
- The advisory response score stays at level 0-1 (`src/_astro/src/game/juice.ts:4-16`); never celebrate a disaster score.

## Open questions

- Should the reopen estimate be a day count, a range, or a traffic-light band?
- Does write-off need an insurance mechanic, or is seed loss enough for the lesson?
- How many playbook actions are useful before the card becomes a menu of synonyms?
- Can a blocked work order show a meaningful wait cost when the engine publishes no future-day verdict?

## Acceptance criteria

- [ ] A student completes the core task without JSON or a tool name.
- [ ] Every expensive action has a preview and confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Pond depth, days ponded and trafficability reason are visible on a blocked field.
- [ ] Prolonged rain pauses a work order and drainage visibly reopens the field.
- [ ] An incident exposes response options with effects and costs.
- [ ] Replant and write-off are compared with cost, window and stand before Confirm.
- [ ] Any unpublished pond or reopen value shows an honest unavailable state.
- [ ] No raw tool name, JSON or field id appears; field, machine and operator are named.
- [ ] Pond depth is mm, costs in farm currency, reopen marked `est.` or `unavailable`.
- [ ] The dialog shows both paths before Confirm and ends in a receipt; Escape closes and returns focus.
- [ ] At 360 px columns stack with no overflow, controls are 44 px and axe is serious/critical clean.
- [ ] A test names the behaviour: rain pauses an order, drainage reopens the field and the recap keeps write-off loss.

## Core dependencies (out of scope)

- Ponding, tile drainage, waterlogging damage, trafficability and incident magnitudes are engine systems; the UI reads them.
- Flood playbook definitions and effects are engine authority, as is replant completion and abandonment settlement.
- Crop drowning tolerance and yield settlement remain engine authority.
- Reopen timing is an engine projection; the UI must not invent a day the engine does not publish.
