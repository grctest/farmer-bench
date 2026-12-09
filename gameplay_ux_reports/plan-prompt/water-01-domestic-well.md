# Domestic well - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/water-01-domestic-well.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** Irrigating a field is a Guided chore and the well/right, winterisation and burst tools exist in More tools and Manual, but there is no Water card, well detail screen, water chip, drought banner, right card or burst banner.

## What the prompt asks for

- Make the well a visible farm character: flow, annual limit, reliability, energy tariff, condition and a status pill.
- Show daily capacity used and annual limit remaining as bars with numbers.
- Explain the drought cut and how much water is deliverable today.
- Make the `WELL-<field>` right legible: field, acres, expiry, remaining ML and an in-place `Renew`.
- Put a water chip on every field card and a `Water` card on the farmstead map.
- Connect an irrigation to its consequences: mm applied, litres, kWh, cents, right consumed and yield protected.
- Keep cold-season duties: winterise before day 280, and repair a burst inside its window.
- Keep setbacks (well, house, surface water) visible when placing or irrigating.
- Offer suggestion cards ("Drought is cutting your well - move this field to the river right") and inbox receipts.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Well header: flow, limit, reliability, tariff, condition, status | no | partial | no | `get_water_status` returns rights, wells and catalog source rows (`src/farmbench/tools/registry/water.ts:112`); no card renders them |
| Capacity and annual-limit bars | no | partial | no | Per-field `waterBudget` exists in the observation (`src/farmbench/engine/observe-alerts.ts:2992-3009`) but `TurnContext` projects no water block (`src/_elysia/app/src/protocol.ts` context shape at `647-671`) |
| Drought cut and deliverable water | no | partial | no | `droughtSeverity` and source `availabilityFactor` are in the observation only; alerts surface generic text |
| Right card: field, acres, expiry, remaining, renew | no | partial | no | `buy_water_right` renews by purchase (`water.ts:256`); Records shows only the right id because detail keys omit water fields (`src/_elysia/app/src/sessions/records.ts:45-62`) |
| Irrigation dialog with source comparison and full preview | partial | partial | no | `Irrigate a field` maps to `irrigate_field` (`src/_astro/src/game/action-catalog.ts:92-100`); the dialog is generic (`src/_astro/src/components/game/action-dialog.tsx:73-131`); `water` domain has no dry-run preview (`src/farmbench/tools/registry.ts:218-230`) |
| Field water chip | no | no | no | Field tiles keep crop, stage and acres only (`src/_astro/src/game/view-model.ts:72-88`) |
| Winterisation countdown and checklist | no | partial | no | `manage_water_ops action=winterise` (`src/farmbench/tools/registry/water-operations.ts:255`), `get_winterisation_status` (`src/farmbench/tools/registry/infrastructure.ts:540`); only an overdue alert exists (`src/farmbench/engine/observe-alerts.ts:1162-1180`) |
| Burst banner and repair | no | partial | no | `repair_burst_pipe` (`infrastructure.ts:600`); burst appears as alert text, not a persistent banner |
| Setback map | no | partial | no | `set_field_setbacks` (`water.ts:531`); no map or distance readout in the client |
| Journal/inbox receipt with settled numbers | partial | partial | partial | Local journal records turn lines (`src/_astro/src/game/language.ts:132-153`); inbox only receives informational tool results (`src/_elysia/app/src/sessions/manager.ts:830-880`) |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No water surface in Guided Farm.** `FarmBoard` renders fields, herds and buildings only (`src/_astro/src/components/game/farm-board.tsx:44-216`); there is no well, river or water-right tile, and `SelectedEntity` summarises a field as crop/stage/acres (`selected-entity.tsx:13-42`).
- **The well is only a tool.** `buy_water_right`, `test_well` and `set_field_setbacks` are specialist actions that never appear in the chore menu (`GameScreen.tsx:198-206` excludes the `specialist` verb) and are reachable only through More tools (`tool-index-dialog.tsx`).
- **No numbers before commitment.** The irrigation dialog derives inputs from the generated schema (`action-catalog.ts:544-561`) and the preview is optional. Because `water` is not a dry-run domain, `buy_water_right` and `manage_water_ops` can only show "This tool does not support dry-run preview" (`manager.ts:669-734`).
- **Drought, capacity and limits are computed but dropped.** The field observation already carries `rightsMl`, `usedMl`, `remainingLitres`, `wellCapacityLpm`, `irrigationWindowAdvice`, `droughtSeverity` and priced sources (`observe-alerts.ts:2960-3015`); `TurnContext.fields` passes them through as untyped `unknown[]` and no component reads them.
- **Winterisation is reactive.** The player learns about the day-280 deadline only after it is overdue, via an alert; `get_winterisation_status` is buried in More tools.
- **Burst repair has no home.** `repair_burst_pipe` is a tool form with no affected-field context, countdown or consequence preview.
- **Alerts lose their verb in Guided Farm.** The alerts tab prints `summaryOf(alert)` only (`journal-panel.tsx:243-259`), while Manual's `AlertList` renders the enabling-tool chip (`src/_astro/src/components/play/evidence-lists.tsx:124-143,220`).

## Proposed UX

- **Water card on the farmstead map** (below the field map): one row per source with a status pill (`Running`, `Drought-limited`, `Winterised`, `Burst`), `150 LPM max · 25 ML/yr · 92% reliable · 12¢/kWh`, and a condition bar. A second row lists each right as `WELL-2 · Field 2 · 40 ac · expires year 4 · 12.4 ML left` with `Renew`.
- **Well detail dialog** opened from the card:
  - Header with name, status pill and condition.
  - Capacity card: `Today 38% used (about 5.5 h left)` and `Season 49% used (12.6 of 25 ML)`, each a bar with the number beside it.
  - Drought banner: `Dry spell - the well delivers about 82% of normal today` with the cut percentage.
  - Right card with expiry, acres and remaining ML.
  - Tabs: `Irrigate`, `Rights`, `Winterise`, `Repairs`, `Setbacks`.
- **Irrigation dialog:** field picker that shows crop, stage and soil-water band; mm slider with the stage-suggested marker; source choice `Well` vs `River` with reliability, tariff and deliverable mm side by side; a preview block that always shows mm, litres, kWh, cents, annual limit after and daily capacity after, plus the one limit that binds.
- **Winterisation panel:** `Deadline day 280 · 46 days left`, a line per irrigated field (`done` / `not started`), cost and crew hours, and `Winterise all` with confirmation.
- **Burst banner** pinned above the chores: `Field 3 line burst - irrigation blocked. Repair 24,000¢ · 17 days left` with `Repair now` and `Inspect`.
- **Primary flow:** (1) the Water card shows the drought chip and a near-limit bar; (2) the player opens it and taps `Irrigate Field 3`; (3) the dialog previews mm/litres/kWh/cents and the alternative source; (4) confirm; (5) the journal shows the settled line and the card's bars move; (6) in autumn the winterisation countdown takes over the card.

## Data and server needs

- Add a typed `water` projection to `TurnContext` (`src/_elysia/app/src/protocol.ts:647-671`): wells (`id`, `fieldId`, `capacityLpm`, `condition`), rights (`id`, `fieldId`, `sourceId`, `annualLimitMl`, `usedMl`, `remainingLitres`, `expiryYearIndex`, `acres`), `droughtSeverity`, source catalog rows (reliability, flow, tariff, deliverable LPM), `lastIrrigationDay`, `winterisation` (`deadlineDay`, per-field status, `burstCostEstimateCents`, `forecastMinC`, `freezeRiskTonight`) and per-field `burstActive`/`burstUntilDay`.
- Project it in `buildTurnContext` from the existing observation data (`observation.ts:63-223`); the field `waterBudget` and `infrastructure.winterisation` already exist.
- Include right/well fields in `EntityRecordView.detail` (or a dedicated `waterRights` list) so Records is useful (`records.ts:45-62`).
- Enable dry-run preview for the `water` domain or add a typed preview payload for `buy_water_right`, `manage_water_ops` and `repair_burst_pipe`.
- Post an inbox receipt for completed water write actions, not only informational tools (`manager.ts:830-880`).

## Accessibility

- Full keyboard path map -> Water card -> well dialog -> tab -> field select -> mm -> preview -> confirm, with a focus trap and focus return to the card.
- Drought, burst and winterised states use icon + word, never colour alone; bars have `role="meter"` with a text value.
- Every number carries a unit (`L`, `ML`, `kWh`, `¢`, `mm`) and uses tabular figures.
- Capacity and right bars have a data-table alternative.
- `prefers-reduced-motion` removes bar animation; values update instantly.
- `LPM`, `ML` and `kWh` are explained in tooltips and in a short glossary line.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can irrigate a field from the well without reading JSON or a tool name.
- [ ] Every irrigation shows mm, litres, kWh and cents before it is confirmed.
- [ ] The drought cut and its effect on today's deliverable water are visible.
- [ ] A right's acres, expiry and remaining volume are visible and renewable in place.
- [ ] The winterisation deadline is visible for weeks and completing it is confirmed.
- [ ] A burst pipe blocks irrigation, shows the repair window and can be repaired.
- [ ] A blocked irrigation explains one specific reason and offers a next action.
- [ ] A rejected action changes no water, cash or right volume.

## Core dependencies (out of scope)

- Well flow, drought severity, reliability and energy tariff come from the water catalog (`src/farmbench/catalog/data/water/water.json`) and the weather engine.
- Daily well capacity, stage weights and the drought cut are engine math; the UI only displays them.
- Burst occurrence, repair window and setback distances are engine rules.
- Yield response to water stress is engine calibration; the UI shows direction and a range, not the formula.
