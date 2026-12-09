# Controlled drainage outlet - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/infra-12-controlled-drainage-outlet.md` against the current FarmBench dashboard.

## Verdict

Partially supported - a student can set, block and unblock a tile outlet through the generic `manage_water_ops` form and read retention and effective drainage from the inbox, but there is no outlet card, field badge, work-window ribbon or release reminder.

## What the prompt asks for

- One physical outlet control per tile-drained field with two understandable states: free-flowing and controlled (blocked).
- A legible trade-off: held water means less runoff and a fuller soil profile, but wetter ground, worse trafficability and tighter work windows.
- Retention and effective drainage shown as numbers tied to the next field operation, never as a status flag.
- The seasonal rhythm taught: hold after harvest in wet weather, release before planting and heavy field work.
- Reversible, fair changes: preview the effect, undo a mistake, never silently lose a season.
- Guided Farm: a `Drainage outlet` card in a field drawer, an outlet badge on the field card (`Blocked 14 days`), a `Release before planting` suggestion and an Inbox reminder on the release date.
- Manual: `More tools` -> `Water` -> `Set drainage outlet` / `Block drainage outlet`, plus a field status panel with mode, blocked days, retention and effective drainage.
- AI cockpit: a drainage timeline of each mode change with the retention seen and the work-window consequence.
- Progression (two tutorials, multi-field dashboard, seasonal plan, automation), specific failure copy, a crew drainage-check duty and full keyboard/contrast/unit support.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Set outlet to controlled or free per field | partial | partial | partial | `manage_water_ops` in `src/farmbench/tools/registry/water-operations.ts` supports `outlet`, `block`, `unblock`; Guided Farm only exposes it as a specialist row in `action-catalog.ts` and `tool-index-dialog.tsx` |
| Inspect outlet mode, blocked days, retention, effective drainage | partial | partial | partial | `get_drainage_status` in `src/farmbench/tools/registry/infrastructure.ts` returns `outletControl`, `outletBlocked`, `outletSetDay`, `retentionPct`, `effectiveDrainageMmPerDay`; the result appears as inbox text in `inbox-card.tsx` |
| Outlet badge on the field card | no | no | no | `view-model.ts` `fieldTiles` keeps only id, label, crop, stage and acres; `farm-board.tsx` draws no drainage state |
| Field drawer with a Drainage tab | no | no | no | `selected-entity.tsx` is the only field detail surface: one summary line plus target actions |
| Retention gauge and work-window ribbon | no | no | no | No gauge or timeline component exists; `trafficable`, `soilWaterMm` and outlet fields are present in `FieldObservation` (`src/farmbench/engine/observe.ts`) but dropped by the frontend projection |
| Release-before-planting suggestion and Inbox reminder | no | no | no | `suggestions.ts` has no drainage rule; the inbox only stores informational tool output (`manager.ts` `captureBatchResult`), with no player-created reminders |
| Preview retention and trafficability before committing | no | partial | no | `action-dialog.tsx` preview shows `PreviewResult` code, changed sections and primitive details only; outlet numbers require a separate `get_drainage_status` read |
| History by field and season | partial | partial | partial | `journal-panel.tsx` keeps a local journal plus the server inbox, filterable only by crops/animals/money, not by field |
| Crew drainage duty and automation rule | no | partial | no | Workforce tools are generic forms in `workforce-panel.tsx`; no automation asset or rule surface appears in `TurnContext` or the UI |
| AI drainage decision timeline | no | no | no | `AIScreen.tsx` streams raw job logs; `RunDetail.tsx` transcript lists tool names and error codes only |

## Gaps

- `src/_astro/src/game/view-model.ts` `fieldTiles` collapses each field to `{id,label,crop,stage,acres}`. `TurnContext.fields` already carries `outletControl`, `outletBlocked`, `effectiveDrainageMmPerDay`, `tileInstalled`, `trafficable`, `soilWaterMm` and `pondedMm`, so the dashboard discards exactly the data this feature needs.
- `src/_astro/src/game/action-catalog.ts` has no drainage definition. `manage_water_ops` arrives through the specialist bucket labelled `Manage Water Ops`, with a raw `action` enum (`frost`, `trough`, `heater`, `service_pivot`, `winterise`, `outlet`, `block`, `unblock`, `status`) and no field-first flow.
- `src/_astro/src/components/game/selected-entity.tsx` offers no field drawer, so there is nowhere to put the gate diagram, gauge, ribbon or history the prompt describes.
- `src/_astro/src/islands/GameScreen.tsx` has no reminder or scheduling surface. The Inbox is a read-only log of informational tool output, and `DeadlineList` renders engine obligations, not player reminders.
- `src/_astro/src/game/suggestions.ts` and `tutorial.ts` are crop-first and know nothing about wet fields, blocked outlets or planting windows.
- `src/_astro/src/components/game/action-dialog.tsx` cannot show retention before/after, trafficability days lost or the next work-window consequence; the preview is a dry-run summary.
- History is not grouped by field or season, and the AI cockpit has no structured decision view.

## Proposed UX

- **Outlet card (field drawer, Drainage tab):** a small gate diagram (`Open` / `Blocked`), a real toggle `Hold water` / `Open gate`, `Retention 0% -> 62%`, `Effective drainage 12 -> 4.5 mm/day`, `Blocked since Day 12`, and one consequence line: `Field work needs the gate open for 3 dry days`. A `What if?` control takes a block day and a release day and shows retention gain, work-window loss and a yield-risk note.
- **Retention gauge:** a labelled bar in percent and millimetres, captioned `Protects: runoff and nutrient loss` / `Costs: trafficability`.
- **Work-window ribbon:** the next 14 days as text chips - `Plantable`, `Too wet`, `Frozen` - tightening while blocked, driven by `trafficable` plus the weather forecast.
- **Blocked banner on the field card:** a persistent strip `Outlet blocked - 14 days · Retention 62%` with `Release` as the primary button.
- **Primary flow:** select a field on the farm board -> the card shows `Wet: 34 mm available water` and `Outlet: free` -> open Drainage -> choose `Controlled (blocked)` -> the preview shows retention, soil-water rise and the trafficability warning -> confirm in a dialog that names field, mode and day -> the badge flips and the gauge updates next tick -> a suggestion appears `Release by Day 108 to plant corn on time` -> release from the card or the Inbox reminder.
- **Manual:** add `Drainage outlet` and `Block drainage outlet` entries under a Water group in `More tools`, mapping to `manage_water_ops` with fixed `action` values, and reuse the same outlet panel beside the selected field.
- **Empty state:** a field without tile drainage shows `No tile system on this field` with an `Install tile drainage` button that opens the existing `install_tile` form.
- **Records:** a `Water` filter in the Records dialog listing drainage-related records per field, and a per-field outlet history in the card.
- **AI cockpit:** a `Drainage` timeline per run listing each outlet change, the retention the model saw and the work window at that moment, sourced from the transcript rather than raw logs.

## Data and server needs

- `TurnContext.fields` already contains the raw observation; add a typed `FieldDetail` (or a `drainage` block) in `src/_elysia/app/src/protocol.ts` so the client does not guess key names: mode, blocked, set day, retention percent, effective mm/day, tile installed/condition, trafficable, soil water.
- Extend `PreviewResult.details` for outlet calls with retention before/after, effective drainage, trafficable days lost and the next operation affected.
- Add a player-reminder model (`reminders: [{id, day, text, action}]`) to `SessionDetail` with a POST route; persist it beside `session-meta.json` so reminders survive reload. This is server work, not engine work.
- Add drainage actions to `action-catalog.ts` with `targetEntity: 'field'` and fixed args `{action: 'outlet', mode: 'controlled'|'free'}` and `{action: 'block'|'unblock'}`.
- Surface automation assets and rules in `TurnContext` if the engine owns them; otherwise keep automation out of the first release.
- Weather days are already in `TurnContext.weather.days`; a small server helper can derive a work-window projection consistently for Manual and Guided Farm.

## Accessibility

- The gate state is text plus icon (`Open`, `Blocked`), never colour alone.
- Retention carries `%` and `mm`; drainage carries `mm/day`; blocked days carry `d`; all use tabular figures.
- The toggle is a real control with a keyboard path and focus ring; the confirmation dialog traps focus and returns it to the card (`useFocusTrap` already exists).
- Reduced motion makes gauge changes instant; no essential information lives in water animation.
- Long outlet lists are filterable by field name and sortable by blocked days.
- Error text is plain language with a next step, announced in the dialog and repeated in the journal.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can block and release an outlet and explain what each state does to water, trafficability and work windows.
- [ ] The outlet card shows retention, effective drainage and the next operation consequence before commitment.
- [ ] A blocked outlet raises a visible warning when the field becomes too wet to work.
- [ ] A release reminder can be set and acted on from the Inbox.
- [ ] Rejections are specific and non-destructive; nothing changes on a failed action.
- [ ] Every outlet change appears in the journal and can be inspected later.
- [ ] The AI cockpit shows the model's outlet decisions and their stated reason.

## Core dependencies (out of scope)

- The drainage coefficient maths, controlled-drainage retention formula, blowout probability and work-window/yield effects are engine-owned; the UI only surfaces their outcomes.
- Whether the outlet is blocked per field or per drainage system is an engine data-model decision.
- Tile design (spacing, depth, cost per acre) belongs to the tile drainage feature.
- If automation rules are engine assets, exposing them is part of the automation feature; the UI must not invent a rule the engine cannot run.
