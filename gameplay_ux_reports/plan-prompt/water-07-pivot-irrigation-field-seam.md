# Pivot, water right and field seam - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/water-07-pivot-irrigation-field-seam.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** An irrigation pass can be booked through the Guided `Irrigate` chore with a dry-run preview, and the pivot/zone tools exist, but the three-check dialog, budget strip, per-zone receipt and persistent failed-pass card do not.

## What the prompt asks for

- Show a single pass as the meeting of three things: the machine, the water right and the field.
- Prevent silent waste: a broken pivot, expired right or saturated field blocks the pass with a reason.
- Make the field water budget a read-only truth: limit, used and last event, never editable here.
- Apply zone factors once and show the per-zone result in the receipt.
- Recover from a failed pass: the failure stays visible and offers the next valid action.
- Provide a pass dialog with three check cards, an amount/zone section, a preview, a budget strip, a receipt and a failed-pass card.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Pass dialog from a field | partial | partial | no | `Irrigate a field` (`src/_astro/src/game/action-catalog.ts:92-100`) opens the generic `ActionDialog` (`action-dialog.tsx:73-131`) |
| Machine check card (pivot condition, uniformity, service) | no | partial | no | `inspect_pivot` (`src/farmbench/tools/registry/field-work.ts:504`) in More tools; machines projection has only condition/down (`src/_elysia/app/src/sessions/observation.ts:83-93`) |
| Water-right check card (source, remaining ML, expiry, renew) | no | partial | no | Right data is not projected; `buy_water_right` exists (`water.ts:256`) |
| Field check card (soil band, saturated, drainage) | no | no | no | Observation has soil water, WFPS and drainage (`observe-views.ts:1930-1945, 2126-2136`); not projected to `TurnContext.fields` |
| Read-only budget strip | no | no | no | `waterBudget` exists per field in the observation (`observe-alerts.ts:2992-3009`) but is not rendered |
| Zone table and per-zone applied | no | partial | no | `set_variable_irrigation` (`crop-animal-expansion.ts:252`); `irrigate_field` accepts zone scope (`field-work.ts:469-490`); no zone table |
| Preview of mm, litres, kWh, cents, binding limit | partial | partial | no | `field_work` accepts dry-run (`src/farmbench/tools/registry.ts:218-230`), but `PreviewResults` shows generic sections and primitive details only (`preview-results.tsx:12-58`) |
| Receipt with settled numbers | partial | partial | no | Journal echoes tool messages (`language.ts:132-153`); inbox only informational results (`manager.ts:830-880`) |
| Persistent failed-pass card with recovery | no | no | no | Failure is a journal line; no card survives the turn |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **One check is missing entirely.** The right and field states are not in the client context, and pivot uniformity is only available by calling `inspect_pivot`. The dialog can show the machine target but not its health.
- **No three-check layout.** The generic dialog stacks a target select and schema inputs (`action-dialog.tsx:73-112`); there is no pass/blocked state per check or per-check action button.
- **Budget strip absent.** The observation's `rightsMl`, `usedMl`, `remainingLitres`, `wellCapacityLpm` and `lastIrrigationDay` are dropped at the projection.
- **Zones are a JSON-ish input.** `zones` is an array input in the generated form; there is no table of `Zone | acres | factor | mm | litres`.
- **Preview is not a receipt.** It lists changed sections and flat details rather than the settled litres, kWh, cents, per-zone applied and field water after.
- **Failure has no persistence.** The player must remember the failed call from the journal; there is no card with `Service pivot`, `Renew right`, `Wait`, `Repair burst`, `Replant field`.
- **No binding-limit line.** A refusal says a code, not which of annual limit, capacity, pivot, saturation or burst blocked it.

## Proposed UX

- **Pass dialog** opened from a field tile (`Irrigate`):
  - Header: field, crop and stage.
  - Three stacked check cards:
    - **Machine:** pivot id, condition, uniformity grade, `Inspect` and `Service`.
    - **Water right:** right id, source, remaining ML, expiry, `Renew`.
    - **Field:** soil-water band with a bar, `Saturated` / `Below wilting` note, drainage state and `Unblock outlet` when relevant.
  - Each card is `Pass` (green check + value) or `Blocked` (red icon + one sentence + the fix button).
- **Amount and zones:** mm slider, then a zone table (`Zone`, `acres`, `factor`, `mm`, `litres`) with a capped total.
- **Preview block:** mm, litres, kWh, cents, field water after, per-zone applied and the binding limit. Confirm is disabled while any card is blocked.
- **Budget strip:** `Limit 25 ML | Used 12.4 ML | Last pass day 148` with a lock icon and a tooltip `Read-only - change it from Rights`.
- **Receipt card** after the pass with the same numbers and a `View in journal` link.
- **Failed-pass card** pinned to the field until dismissed: the exact blocker, what was left behind (`No water applied · No energy charged · No right consumed`), and buttons `Service pivot`, `Renew right`, `Wait`, `Repair burst`, `Replant field`.
- **Primary flow:** (1) the field tile shows a pivot chip and a water band; (2) the player opens Irrigate; (3) the three cards show one red item; (4) they fix it from the card; (5) the preview updates and they confirm; (6) the receipt lists per-zone applied and the budget strip moves.

## Data and server needs

- Project per-field pass inputs into `TurnContext.fields`: `soilWaterMm`, `fieldCapacityMm`, `wiltingPointMm`, `waterFilledPoreSpace`, `trafficable`, `tileInstalled`, `outletBlocked`, and the `waterBudget` block.
- Project rights and wells with expiry and remaining ML, plus source catalog rows and drought severity.
- Add pivot state (`machineId`, `fieldId`, `uniformityPct`, `cloggedNozzles`, `underWateredPct`, `lastInspectionDay`, `condition`) to the machines projection (`observation.ts:83-93`).
- Return a typed `irrigationPreview` from the dry-run gate: mm, litres, kWh, cents, field water after, per-zone mm/litres, binding limit and blocking checks.
- Post a receipt for the completed pass, not only informational results.
- Keep failed-pass state client-side (last turn context) or add a `failures` list to the session detail.

## Accessibility

- Keyboard path through the three check cards, amount slider, zone table and confirm; each card announces `pass` or `blocked` as text.
- Traffic-light states always include a word and an icon.
- Zone tables are real tables with headers; numbers use units and tabular figures.
- Reduced motion: no sprinkler animation; the receipt appears at once.
- Plain-language definitions for `uniformity`, `wilting point`, `zone factor` and `binding limit`.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can complete a pass from the field card without reading JSON or a tool name.
- [ ] The three checks (machine, right, field) are visible in one dialog.
- [ ] A broken pivot cannot apply water, and the block names the pivot.
- [ ] A saturated or below-wilting field is refused with a next action.
- [ ] The budget strip is clearly read-only.
- [ ] Per-zone factors are shown in the preview and the receipt and applied once.
- [ ] A failed pass leaves a persistent card with the recovery action.
- [ ] A refused pass changes nothing.

## Core dependencies (out of scope)

- Feasibility gate order and rejection codes are engine rules.
- Pivot uniformity, zone factor caps and settlement math are engine calibration.
- Soil-water response and crop yield effects are engine models.
- The budget view's data is engine state; the UI only presents it read-only.
