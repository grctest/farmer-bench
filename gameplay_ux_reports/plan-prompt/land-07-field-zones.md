# Field zones - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/land-07-field-zones.md` against the current FarmBench dashboard.

## Verdict

Partially supported - zone-scoped field work is possible through generic forms (`zoneId`/`zones` arguments on `plant_field`, `spray_field`, `harvest_field`), and `get_management_zones`/`get_zone_detail` are available tools, but there is no zone board, editor, map overlay, briefing or heterogeneous rollup.

## What the prompt asks for

- Zones visible everywhere: map, field card and work orders.
- Create zones from soil samples or draw them by hand, bounded to 1-6 zones whose acres add up to the field.
- Each zone's soil and yield potential in a readable band, not a raw number.
- Zone-scoped planting, spraying and harvesting that never silently becomes a whole-field order.
- An honest rollup that names the lagging zone instead of averaging it away.
- Plain-language reasons for blocked zone work (spray interval, re-entry, plant-back, buffer).
- Zones, zone soil and zone history persist across seasons.
- Guided Farm Zones tab, map overlay, inbox briefing and field-card chips; Manual zone form with field and zone pickers; AI zone briefing.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| See zones on the map | no | no | no | Map tiles draw one rectangle per field with crop/stage/acres only (`farm-board.tsx:93-159`, `farm-map.tsx:56-120`) |
| Field card zone chips | no | no | no | Selected entity is a one-line summary (`selected-entity.tsx:13-42`) |
| Zone table with soil, yield potential, crop | no | partial | no | `get_management_zones`/`get_zone_detail` are generic tool entries (`PlayScreen.tsx:667-792`) rendered as a tool result, not a board |
| Create/edit zones from samples or shapes | partial | partial | no | Tools exist; form fields are raw text/number inputs via `SchemaForm` (`schema-form.tsx`) |
| Zone-scoped plant/spray/harvest | partial | partial | no | Field-work tools accept `zoneId`/`zones` (`src/farmbench/tools/registry/field-work.ts:224-281`); the Guided dialog shows them as text inputs, not a zone picker (`action-dialog.tsx:181-284`) |
| Prevent silent whole-field fallback | no | no | no | No UI distinction; omitting the zone arg is the documented whole-field path |
| Name the lagging zone in the rollup | no | no | no | No rollup view; field tiles show a single crop/stage |
| Blocked zone reason and next date | partial | partial | no | Tool error code/message only (`language.ts:32-38`) |
| Zone history across seasons | no | no | no | Observation carries zones but the frontend discards them (`view-model.ts:72-88`) |

## Gaps

- The observation already includes per-zone id, acres, stage, GDD and status (`src/farmbench/engine/observe.ts` field projection), but `view-model.ts` keeps only id, crop, stage and acres - the zone data is thrown away in the UI layer.
- No zone board, editor, yield-potential control or acre reconciliation counter.
- The action dialog treats `zoneId`/`zones` as free text; there is no zone picker tied to the selected field, so a typo becomes a refusal or, worse, an omitted zone and a whole-field order.
- No briefing card, no alert-to-zone link, no per-zone journal lines, no zone history.
- Records lists the field once; zones are not expandable rows (`records-dialog.tsx:76-105`).

## Proposed UX

- **Zones tab** on the field detail drawer: a real table with one row per zone - name, acres, soil texture, yield-potential bar with band word, crop and stage, moisture/trafficability chip and alert chip.
- **Zone editor**: the field map with draggable shapes plus a keyboard-editable table underneath; a live "38.4 of 40.0 ac" counter, zone count against 1-6, a yield-potential slider with numeric field, and "Reset to samples".
- **Zone picker in work dialogs**: when a field with zones is chosen, show zone checkboxes with acres and a running acre/seed/cost total; an explicit "Whole field" option that must be chosen, never a default.
- **Heterogeneous rollup** on the field card: "Field average 82% - but Zone 3 is at 41%. Inspect Zone 3" with a link, and a per-zone journal breakdown after each action.
- **Zone briefing** in the inbox when a zone diverges, with the next enabling action.
- Primary flow: zone alert -> zone board -> select zones -> preview acres/seed/cost/blocks -> commit -> per-zone journal -> rollup.

## Data and server needs

- Extend `TurnContext` with a typed `FieldZoneView` (id, name, acres, soil, yield potential, stage, GDD, moisture, trafficability, alerts, history) instead of discarding the observation's zone projection.
- Protocol additions: `FieldZoneView`, `ZoneBriefingView`, `ZoneWorkPreviewView` in `protocol.ts`; route `GET /api/sessions/:id/fields/:fieldId/zones`.
- Work previews should return per-zone blocked reasons and the next valid date; today `PreviewResult` only has `changedSections` and `message` (`protocol.ts:690-698`).
- `redactSeeds` strips keys containing "seed" (`observation.ts:22-36`), which currently removes seed-lot identity from zone planting previews - a safe zone seed summary is needed.
- `records.ts` is a generic walker (`records.ts:135-185`); zone history is not exposed there, so it must come from the observation projection.

## Accessibility

- Zone map overlay has a keyboard-editable table alternative; dragging is never required.
- Zones use labels and patterns as well as color.
- Yield potential is announced as a number with a band word.
- The zone board is a table with headers and a caption.
- Reduced motion removes hover animation; focus moves from field card to zone board and back.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Zone count and acre total are validated before saving.
- [ ] A zone-scoped order never becomes a whole-field order without an explicit choice.
- [ ] A blocked zone spray names the reason and the next valid date or zone.
- [ ] The field rollup names any lagging zone instead of hiding it in an average.
- [ ] Zone histories survive into the next season and the board is keyboard/screen-reader readable.

## Core dependencies (out of scope)

- Soil sampling, zone soil derivation, yield-potential effect on harvest and zone NAV are engine models.
- Spatial realism gating (`realism_v1`) and the bit-identical `standard` path are engine rules.
- Per-zone weather and microclimate come from the weather system; the UI displays them.
