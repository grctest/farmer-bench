# Plug-and-transplant nursery - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/102-transplant-nursery-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine already models bounded transplant batches, expiry alerts and a population-adjusted establishment bonus, but the dashboard exposes them only through specialist tool forms, a generic stand card and a raw observation summary that no screen reads.

## What the prompt asks for

- A Nursery card on the farmstead map and a Bench screen with Tray, Ready, Windows and Season tabs.
- A batch header that is always visible: trays, cells used against the cap, ready batches, expiring batches and the next planting window.
- Batch cards with a unique id, crop, cells, sown/ready/expiry dates, assigned field and a status chip (growing, ready, expiring, expired).
- A plant-out dialog that names the batch, the field, the work-order resources, the establishment bonus and the forecast band - never a silent switch to direct seed.
- Readiness and expiry alerts that name the next enabling action, not just a warning.
- A weather strip with frost risk for a freshly planted stand, plus a text summary and a table toggle.
- A field stand card with population against target, a replant-recommended flag and the history of what happened after planting.
- A Season tab comparing two cycles on plug cost, labour, lost batches and sale net, with an explicit "not enough settled data" row.
- The economics of plug cost, labour and lost-batch risk against the established crop's sale.
- Empty states, failure/recovery messages, work-order binding and queue visibility.
- Accessibility: full keyboard path, non-color status, units, reduced motion and 8th-grade copy.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Nursery card on the map / Bench screen with four tabs | no | no | no | `farm-board.tsx:118-129` draws only fields, herds and buildings; `office-dialog.tsx:53-189` has no Nursery tab or desk |
| Batch header and batch card (id, cells, ready, expiry, status) | no | no | no | `observe.ts:2864-2867` publishes only `transplants.batchCount/readyBatches`; `greenhouse.ts:255-267` returns full batch rows; nothing in `src/_astro` reads either |
| Raise a batch | partial | yes | no | `crop-animal-expansion.ts:845-877` (`raise_transplants`); unmapped in `action-catalog.ts`, so it surfaces only through the specialist list at `action-catalog.ts:1250-1264` |
| Plant out a ready batch into a planting work order | partial | yes | no | `crop-animal-expansion.ts:883-1032`; same specialist-only path; the ordinary Plant chore is `action-catalog.ts:44-52` |
| Readiness / expiry alert naming the next action | partial | partial | no | `greenhouse.ts:269-275` returns `transplantAlerts` with `requires/enablingTool`; `journal-panel.tsx:124-127` renders alerts generically; `suggestions.ts` has no transplant branch |
| Weather strip / forecast band for a fresh stand | partial | partial | no | `farm-summary.tsx:83-89` shows today only; the 7-day `WeatherCard` is Manual-only (`PlayScreen.tsx:522`, `weather-card.tsx:71-157`); `field-stand-card.tsx:133-154` renders a band only when the observation carries `weatherOutlook` |
| Replant a thin stand | partial | partial | no | `field-stand-card.tsx:175-257` shows the engine verdict, but the button opens the generic `plant` action (`:241-257`); `get_replant_advice` exists at `observability.ts:2744` and is unmapped |
| Two-cycle season comparison | no | no | no | No component or projection; `glossary.ts` has no nursery terms |
| Empty and failure states in nursery language | no | no | no | Tool forms show engine codes through `outcome-banner.tsx`; no nursery empty state exists |
| Accessibility of a nursery surface | no | partial | no | `action-dialog.tsx:64,93-101` traps focus in the generic form; there is no tray list, tab set or weather table to make accessible |

Legend: yes = a dedicated, complete surface exists; partial = the capability exists but only through generic tool forms, raw records or a fragment; no = nothing in the dashboard.

## Gaps

- `protocol.ts:1191-1219` `TurnContext` has no nursery slice and `DeskViews` (`protocol.ts:931-962`) has no transplants desk, although the engine observation already carries `transplants` (`observe.ts:2864-2867`, spread at `observe.ts:3962`).
- `action-catalog.ts` defines no `raise_transplants`, `plant_transplants` or `get_replant_advice` action, so all three flatten into the specialist group with humanized tool names (`action-catalog.ts:1250-1264`) beside hundreds of registry tools.
- Batch ids are not offered as a picker: `entity-options.ts:111` only maps `batchId` to processing batches, so the plant-out form falls back to a free-text field (`action-catalog.ts:1136-1154`).
- `field-stand-card.tsx` is mounted only inside the Crop desk (`crop-desk.tsx:33`), not on the field selection card, and its replant action is not batch-aware.
- No tray list, no expiry countdown, no growing/ready/expiring/expired chip vocabulary and no discard action for an expired batch.
- No establishment-bonus line in the guided preview: `establishmentFactorPct` and `establishmentBonusPct` appear only in the tool result details (`crop-animal-expansion.ts:1026-1028`), which the journal can expand as key/value (`journal-panel.tsx:199-220`).
- `suggestions.ts` (`:111-330`) never suggests planting a ready batch or warns of expiry; `tutorial.ts:70-107` has no transplant objective; `hints.ts:3-32` has no transplant hint.
- `glossary.ts` defines "Stand" and "Seedbed" but not plug, cell, tray, establishment bonus or transplant.
- No two-cycle economics view; the only enterprise margin view is the flower budget in the Finance desk (`finance-desk.tsx:728-761`).

## Proposed UX

- **Nursery card on the farmstead map** beside fields and herds, with a live line: "2 trays · 3,200/5,000 cells · 1 ready · 1 expiring · next window day 148". Selecting it opens the Bench.
- **Bench screen** with a persistent header and four tabs:
  - **Tray:** one card per batch. A chip row with icon and word for Growing / Ready / Expiring / Expired; id in mono; crop; `cells used/cap`; sown, ready and expires dates; "unassigned" or the bound field. A ready card carries the primary verb "Plant out"; an expiring card says "Expires in 2 days"; an expired card says "Can't be planted" and offers a quiet "Discard".
  - **Ready:** the same cards filtered to ready and expiring, sorted by expiry, each with the next planting window for its candidate fields.
  - **Windows:** the seven-day weather band per field with frost risk, a text summary and a table toggle; fields too wet or frozen are labelled.
  - **Season:** two cycle columns (plug cost, labour, lost batches, sale net) plus a difference row; any value absent from the settled books reads "not enough settled data".
- **Plant-out dialog:** step 1 picks the batch (a real list, never typed) and the field; step 2 previews the batch id and cells, field and acres, machine/operator binding, the capped settled establishment bonus with its basis, and the forecast band for the next few days. The confirm button says "Plant batch T-14", not "Plant".
- **Alert card** in the inbox and on the Nursery card: "Batch T-14 is ready and expires in 2 days. Plant it or lose it." with "Plant out" and "Open tray".
- **Field stand card**, also shown on the field selection card: population against target, the engine's replant flag, and the history of what was planted (batch id, date, stand result). "Replant" offers a ready batch or seed with the cost line for each.
- **Empty states:** "No trays yet. Raise your first batch and the ready date will appear here." and "No planting window in the next 7 days - the tray keeps."

Primary flow: map -> Nursery -> Tray -> ready batch -> Plant out -> batch and field preview -> confirm -> work order queued -> field stand updates -> journal line with the batch id -> Season tab at year end.

## Data and server needs

- A typed `TransplantDeskView` in `protocol.ts`: `benchCapCells`, `batches[]` (`batchId`, `cropId`, `cells`, `sownDay`, `readyDay`, `readyThroughDay`, `expiryDay`, `assignedFieldId`, `status`, and `healthPct` only if the engine publishes it), `alerts[]` (`id`, `message`, `severity`, `requires`, `enablingTool`) and `seasonCycles[]`.
- Project the existing observation `transplants` slice (`observe.ts:2864-2867`) and the greenhouse batch rows (`greenhouse.ts:255-267`) through `buildDesks` (`observation.ts:610-653`), bounded by `MAX_DESK_ARRAY` (`observation.ts:109`).
- Add `batchId` entity options from the projected batches (`entity-options.ts:111`) so plant-out is a picker.
- Extend `PreviewResult.details` for `plant_transplants` with batch, field, work-order, establishment bonus and forecast band so the review step can show them before commit.
- Publish the planting-window band from `context.weather.days` (`protocol.ts:1163-1166`) or through the `weatherOutlook` shape the stand card already reads (`field-stand-card.tsx:69-95`).
- Build the two-cycle comparison only from settled ledger lines; a missing line is `unavailable`, never a client-side guess.
- Keep redaction: batch ids and aggregate costs survive, hidden seeds do not.

## Accessibility

- Keyboard path: map -> Nursery card -> tab list (arrow keys with roving tabindex, like the herd tabs at `animals-desk.tsx:608-626`) -> batch -> Plant out -> field picker -> Review -> Do it; focus is trapped (`action-dialog.tsx:64`) and restored.
- Status never color-only: every chip carries an icon and a word, and expiry also shows a day count.
- Units everywhere with tabular figures: cells, trays, days, plants/ac, $/tray.
- The weather band has a text summary plus a data-table toggle; the Season comparison is a table, not only bars.
- Reduced motion removes tray fill and field transitions; final counts remain (`juice.ts:8-21`).
- 8th-grade copy; plug, cell, establishment bonus and stand are linked to the Handbook on first use (`action-dialog.tsx:113-126`), which requires the terms to exist in `glossary.ts`.

## Player mental model and learnability

- **Prerequisites:** a plug is a young plant; a tray has finite cells; a plant has a planting window; weather after planting affects the stand.
- **Likely misconception:** "An empty tray means the planter will use seed instead." The plant-out dialog names the batch and work order, and the field card shows which batch established it.
- **First success:** raising a tray and watching the ready chip appear on the bench.
- **Teaching order:** raise a tray -> wait for ready -> plant out -> read the weather window -> replant a thin stand -> compare two cycles.
- **Safe practice:** practice mode with a forgiving field; an expired batch is preserved, not destroyed; planting is previewed before confirm.

## Usability risks

- **Planting looks like direct seed** - prevention: the plant-out confirm names the batch and work order, and the preview shows the establishment bonus; recovery: the journal records the consumed batch id.
- **A batch expires unnoticed** - prevention: a tray countdown, an inbox alert and a suggestion card; recovery: the expired batch stays visible with a discard action and a "raise a new tray" link.
- **Weather damage is blamed on the wrong cause** - prevention: the journal names the weather event and the affected field; recovery: field history shows each event with its magnitude and date.
- **Trust risk: the establishment bonus looks bigger than it is** - prevention: show the capped, settled value with its basis, never a marketing number; recovery: the planting receipt repeats it line by line.

## Emotional experience and pacing

- **Before:** tender responsibility for a bench of living starts.
- **During:** timing tension as readiness and the weather window converge; the tray countdown is the drumbeat.
- **After:** satisfaction at an even stand; acceptance, not confusion, when a window is missed.
- **Peak and ending:** a field established from your own tray is the peak; the two-cycle comparison is the ending. Remove blame ambiguity - every lost batch or thin stand gets a named cause.

## Juice and feedback moments

- **Batch turns ready** (level 2): the tray cells fill green once and the ready chip pops; reduced motion: chip only; sound: a soft chime, opt-in.
- **Plant-out settles** (level 2): the tray empties and the field card settles on the new stand count; reduced motion: final counts; sound: a soil press, opt-in.
- **Frost window closes** (level 1): a calm amber card naming the cause and next action; reduced motion: static card; sound: one low note, opt-in.
- **Two-cycle comparison** (level 3, milestone): the two columns settle side by side and the difference row highlights; reduced motion: final table; sound: none.

## Open questions

- Should one tray hold one crop or a mix of varieties, and which teaches the batch model better?
- How much weather uncertainty between "ready" and "planted" makes the choice a gamble rather than a decision?
- Is the tray or the field card the better place to teach the establishment bonus?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every batch shows a unique id, a cell cap, a ready date and an expiry.
- [ ] Plant-out consumes exactly one batch into a planting work order and never silently plants direct seed.
- [ ] Readiness and expiry alerts name the next enabling action.
- [ ] A missed window leaves the tray and the field intact with a recovery action.
- [ ] A weather event's effect on the stand is attributed in the journal, and no batch-health value is invented if the engine does not publish one.
- [ ] The establishment bonus shown is the settled, capped value.
- [ ] The two-cycle comparison separates plug cost, labour and lost batches from sale net.

## Core dependencies (out of scope)

- Batch caps, expiry, the establishment bonus and the weather factor are engine rules (`src/farmbench/engine/transplants.ts`); the UI displays their results.
- Work-order resource binding and scheduling are engine systems (`createPlantingWorkOrder` via `crop-animal-expansion.ts:912-931`).
- Crop and plug prices are catalog truth.
- Batch health is not an engine field today; if it stays absent, the UI shows "not tracked" instead of a gauge.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): flower stand/lot detail; unified sale-gate banner across livestock/milk/flower/grain; herd-work slice; field-card primitive; workspace tabs; ~75 code sentences.
- **Still open:**
  - `protocol.ts:1191-1219` `TurnContext` has no nursery slice and `DeskViews` (`protocol.ts:931-962`) has no transplants desk, although the engine observation already carries `transplants` (`observe.ts:2864-2867`, spread at `observe.ts:3962`).
  - `action-catalog.ts` defines no `raise_transplants`, `plant_transplants` or `get_replant_advice` action, so all three flatten into the specialist group with humanized tool names (`action-catalog.ts:1250-1264`) beside hundreds of registry tools.
  - Batch ids are not offered as a picker: `entity-options.ts:111` only maps `batchId` to processing batches, so the plant-out form falls back to a free-text field (`action-catalog.ts:1136-1154`).
  - `field-stand-card.tsx` is mounted only inside the Crop desk (`crop-desk.tsx:33`), not on the field selection card, and its replant action is not batch-aware.
  - No tray list, no expiry countdown, no growing/ready/expiring/expired chip vocabulary and no discard action for an expired batch.
  - No establishment-bonus line in the guided preview: `establishmentFactorPct` and `establishmentBonusPct` appear only in the tool result details (`crop-animal-expansion.ts:1026-1028`), which the journal can expand as key/value (`journal-panel.tsx:199-220`).
  - `suggestions.ts` (`:111-330`) never suggests planting a ready batch or warns of expiry; `tutorial.ts:70-107` has no transplant objective; `hints.ts:3-32` has no transplant hint.
  - `glossary.ts` defines "Stand" and "Seedbed" but not plug, cell, tray, establishment bonus or transplant.
  - No two-cycle economics view; the only enterprise margin view is the flower budget in the Finance desk (`finance-desk.tsx:728-761`).
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
