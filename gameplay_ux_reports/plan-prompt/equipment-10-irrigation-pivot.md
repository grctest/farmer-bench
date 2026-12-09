# Irrigation pivot - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-10-irrigation-pivot.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - Irrigate is a Guided chore and the pivot tools exist in Manual, but there is no pivot asset page, moisture-band planner, winterisation countdown or burst-pipe recovery card.

## What the prompt asks for

- Make water stress legible per field: which field is thirsty, how thirsty, and what a pass will cost before committing.
- Turn the 28-day pivot lead into a planning decision with a tracked install date.
- Make winterisation a visible deadline with a repairable consequence (burst pipe), not a silent loss.
- Teach wilting point / field capacity / saturation so watering a full root zone reads as waste.
- Show honest economics: water, diesel, engine hours, maintenance versus yield recovered.
- Keep every pass, breakdown and repair traceable in records and the inbox.
- Provide a pivot asset page, an irrigation planner, a winterisation panel, a shop compare card and useful empty states.
- Support a crew winterisation duty and an irrigation-controller policy whose automatic runs are all logged.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| See water stress / deficit per field | no | no | no | Field tiles keep only crop, stage and acres (`view-model.ts:72-88`); `context.fields` already carries `soilWaterMm`, `waterFilledPoreSpace` from `observe-views.ts:1935` |
| Irrigate a field with a preview | partial | yes | no | Irrigate maps to `irrigate_field` (`action-catalog.ts:92-100`); preview is the generic section/detail list (`preview-results.tsx:12-58`) |
| Set rate and duration with live cost/benefit | partial | partial | no | Inputs are derived from the generated schema (`action-catalog.ts:544-561`), with plain labels and no moisture bands |
| Track the 28-day delivery | no | no | no | Machinery projection is condition/down only (`observation.ts:83-93`); lead time lives only in the catalog |
| Winterise before the freeze | no | partial | no | `winterise_irrigation` is not in the Guided catalog; it is a specialist tool in More tools with no declared schema |
| See burst-pipe consequence and repair | no | partial | no | Only engine alerts/inbox text (`evidence-lists.tsx:143-239`, `inbox-card.tsx:109-160`) |
| Pivot condition, hours, calibration | no | partial | no | Holdings shows condition and down (`holdings-card.tsx:64-81`); `get_machinery_status` returns the rest as inbox text/JSON |
| Post-run summary and records | partial | partial | no | Journal is browser-local (`language.ts:117-153`); Records is a generic entity directory (`records-dialog.tsx`) |
| Controller / automation policy | no | no | no | No policy surface exists in the client |

Legend: yes = a dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No pivot asset page.** `machines` in `TurnContext` carries only `machineId`, `name`, `condition`, `outOfService` and `repairTimeDays` (`observation.ts:83-93`), so bound field, install date, engine hours, fuel, calibration and winterised state never reach the dashboard.
- **The planner is a generic action dialog.** It offers a field select, schema-derived number/text inputs and a preview of `changedSections` plus flat `details` (`action-dialog.tsx:104-131`). There is no soil-moisture gauge, ET deficit, rate slider with live economics, or "near capacity" warning.
- **Winterisation is buried.** It sits in the More-tools index and has no declared input schema, so Manual falls back to the key/value or JSON editor (`schema-form.tsx:856-877`).
- **No freeze countdown.** The engine's day-280 deadline may appear as an alert, but there is no persistent amber/red chip or "pipes at risk" state anywhere.
- **A burst pipe is a log line.** It appears as a generic alert or inbox entry, not as a recovery card with a repair quote, downtime estimate and contractor fallback.
- **The shop has no pivot compare.** The Equipment tab only opens the `buy_machine` form (`shop-dialog.tsx:124-133`); there is no new/used/lease comparison, lead-time row, or "sold new and installed per field only" explanation.
- **The AI cockpit cannot audit pivot decisions.** It launches jobs and streams raw logs (`AIScreen.tsx:572-674`); recent decisions link to a transcript that lists tool names only (`RunDetail.tsx:617-630`).

## Proposed UX

- **Pivot asset page** (a machine drawer from Guided or a `/game/equipment/:machineId` panel): name, bound field, condition ring, engine hours, service due, install date, calibration status, winterised badge, and a large water-balance chart with wilting-point / field-capacity / saturation bands.
- **Irrigation Planner dialog** opened from a field's Water chip: bound-field chip with an explicit "change binding" flow, moisture gauge with labelled bands, ET deficit, application-rate slider, duration, and a live preview of applied mm, diesel, engine hours, cost, expected stress relief, plus "near capacity" or "freeze risk" warnings.
- **Winterisation panel** on the pivot card: freeze date, days remaining, checklist, lay-up cost, "pipes at risk" state and one confirm button. A countdown chip turns amber at 14 days and red at 3.
- **Post-run summary card** and **burst-pipe recovery card** with repair quote, downtime and contractor fallback.
- **Empty states:** "Install an irrigation pivot" with a shop CTA; before delivery, a delivery tracker replaces the Water action.
- **Primary flow:** field card reads "Water deficit: 38 mm - yield risk high" -> open planner -> confirm bound field -> adjust rate/duration and watch the preview -> confirm -> summary card and ledger line -> schedule the next check or winterise.

## Data and server needs

- Extend the machinery projection (`observation.ts:83`) with `equipmentId`, bound field, delivery/available day, engine hours, fuel, calibration state, winterised state and repair ETA.
- Promote pivot state into `TurnContext`: soil-water mm, field capacity, wilting point, saturation, ET deficit and stress factor per field (already computed in the observation field block, `observe-views.ts:1935-2120`), plus pivot uniformity/nozzle state from `inspect_pivot`.
- Add pivot records (runs, maintenance, winterisation, repairs) to `collectEntityRecords` (`records.ts:135`) or a typed `PivotView` in `protocol.ts`.
- Expose the freeze deadline as a structured deadline with `enablingTool: winterise_irrigation` so the UI can render a countdown chip.
- Return typed preview details for `irrigate_field` (mm, litres, diesel, cost, hours, ET delta) instead of primitive key/values; keep dry-run gating in `manager.ts:669-734`.

## Accessibility

- The Water action is tab-reachable; focus lands on the rate slider, arrows adjust, Enter previews, and Confirm is a separate explicit button.
- Moisture bands use labels and hatch patterns as well as colour; warnings pair an icon with text.
- Reduced motion stops sprinkler animation and chart tweening.
- Numbers carry units (mm, %, h, L, currency) with thousands separators; deltas are signed and explained in words.
- Gauges expose text alternatives such as "42% of field capacity" for screen readers.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A saturated field is refused in plain language with a next step.
- [ ] The winterisation deadline is visible at least 14 days ahead; missing it produces a visible repair task.
- [ ] Water applied appears in field moisture and in the ledger exactly once.
- [ ] The contractor fallback is offered when the pivot is out of service.
- [ ] A pivot bound to field A cannot silently water field B.

## Core dependencies (out of scope)

- The ET model, water-stress yield response, field-capacity arithmetic, burst-pipe probability, lay-up fee, diesel pricing and auction noise are engine-owned; the UX only surfaces their outcomes.
- Whether the pump consumes fuel from a buffer, and any yard-tank reserve behaviour, must come from the engine; do not invent a fuel gauge the simulation cannot honour.
- If irrigation calibration or a cold-start penalty is not live in a given build, hide the control rather than showing a dead dial.
- Auction commission, transport fees and depreciation floors are engine economics; the UI displays the final numbers.
