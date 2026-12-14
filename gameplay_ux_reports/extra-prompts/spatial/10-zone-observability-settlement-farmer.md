# Zone-observability-settlement farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/spatial/10-zone-observability-settlement-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine fans whole-field verbs out per zone, skips with a `MIXED_FIELD_USE_ZONE_TOOL` notice and commits each zone idempotently, and zone data reaches the Office records and `get_field_status`/`get_zone_detail`, but the Guided Farm has no zone list, no fanout plan before commit, no per-zone receipts and no zone evidence card.

## What the prompt asks for

- A field card zone list with acres, crop chip, stage, days in stage and a state word (planted, ready, fallow, different crop).
- `Plant all zones` and `Harvest all zones` verbs, a fanout plan dialog, and a mixed-field notice before confirm.
- A per-zone settlement receipt with amount, quality and a settle-once id, plus a double-settle guard that links to the existing receipt.
- Guarantees that each zone is planted once, advances once per tick and settles at most once.
- A Zone lifecycle evidence card with pass, fail or unavailable per guarantee.
- Manual per-zone pickers for plant and harvest.
- An AI job view showing the fanout plan, skipped zones and settlement ids.
- Honest unavailable zone state, never shown as fallow.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Zone list with crop, stage, state | partial | partial | no | `observe.ts:3721` publishes `zones` with id, acres, standStage, gdd and status, but `view-model.ts:130` discards them; the Office field desk lists zone records via `collectEntityRecords` (`records.ts:178`) |
| Fanout plan before commit | no | no | no | Planning exists engine-side (`zone-fanout.ts:199` `planPlantFanout`, `planHarvestFanout`), but `ActionDialog` preview prints raw `details` only (`action-dialog.tsx:264`) |
| Mixed-field notice before confirm | no | no | no | `mixedFieldNotice` (`zone-fanout.ts:155`) is attached to the booked order and appears in the journal after the fact (`journal-panel.tsx` inbox text) |
| Plant once / advance once per tick | no | no | no | Engine-owned (`crop-zones.ts` `advanceAllZones`); no player-visible evidence |
| Harvest once / settle at most once | no | no | no | `committedZones` guard (`scheduler/work-orders.ts:1379`) is idempotent, but `WorkOrderObservation` (`observe.ts:1651`) does not publish it |
| Per-zone settlement receipt | no | no | no | `settleZonedHarvest` returns a structured settlement (`crop-zone-commit.ts:306`), rendered only as raw tool details |
| Double-settle guard with existing receipt | no | no | no | No UI reads committed zone state |
| Zone lifecycle evidence card | no | no | no | `SeasonRecap` has no zone section (`season-recap.ts:295`) |
| Per-zone pickers in the action form | no | no | no | `zoneId`/`zones` are accepted by the engine (`registry.ts:1116`, `:1121`) but are optional schema keys not in `extraInputs`, so only the Expert JSON editor can send them (`action-dialog.tsx:202`) |
| Unavailable zone state labelled | no | no | no | No zone surface exists to label it |

Legend: yes = the mode can do this today; partial = a fragment exists but not the player-facing requirement (a raw tool read reachable from More tools counts as partial); no = nothing in that mode.

## Gaps

- `src/_astro/src/game/view-model.ts:130` `fieldTiles` keeps only id, label, crop, stage and acres, so the zone array already published at `observe.ts:3721` never reaches the map or the field card.
- `src/_astro/src/components/game/field-desk.tsx:98` `scalarEntries` recurses only plain objects (`:120`), so `zones` (an array) contributes nothing; the field hints at `:160` cannot show per-zone state.
- `src/_astro/src/components/game/action-dialog.tsx:202` hides any optional argument behind the Expert JSON editor; a student has no zone picker, no per-zone row and no skip reason before pressing `Do it`.
- The fanout plan is computed at commit time (`registry-work-orders.ts:292` `headlineSkips`), so the first time a student learns a zone will be skipped is after the work is booked.
- `src/farmbench/engine/observe.ts:1651` `WorkOrderObservation` omits `committedZones`, so the UI cannot show which zones settled or link a repeat to the existing receipt.
- No component renders a settlement receipt per zone; `ZonedHarvestSettlement` travels as a tool envelope detail and is shown as an unlabelled `key: value` list in the journal.
- `src/_astro/src/game/glossary.ts` has no "zone" or "fanout" entry, so the first-use explanations have no home.
- The AI cockpit job view (`AIScreen.tsx:735`) shows day and phase only; no fanout plan, skipped zones or settlement ids.

## Proposed UX

- **Field card zone list:** under the selected field, one row per zone: zone id, acres, crop chip, stage, days in stage, and a state chip with icon plus word (`planted`, `ready`, `fallow`, `different crop`, `unavailable`). A footer reconciles acres: "Zones 118 ac + headland 2 ac = field 120 ac".
- **Zone verbs:** `Plant all zones` and `Harvest all zones` on the field card beside the whole-field verbs. `Plant all zones` opens the plan.
- **Fanout plan dialog:** a table with one row per zone - `will plant`, `skip: already planted`, `skip: different crop`, `skip: still growing` - a total acreage line and an amber notice "Mixed field - 2 zones will be skipped" before the confirm button. Skipped rows are sorted first.
- **Settlement receipt:** after commit, one receipt per zone with the amount, unit, quality and a `settled once` id; the field card totals are derived from the receipts and shown as "Total from 3 receipts".
- **Double-settle guard:** pressing Harvest on a settled zone shows "This zone is already settled today" with a link that opens the existing receipt instead of counting again.
- **Evidence card:** in the season recap, rows for Plan coverage, Plant once, Advance once, Harvest once, Settle once and Totals reconcile, each `pass`, `fail` or `unavailable`.
- **Unavailable state:** when the engine publishes no zone crop, the row says "Zone state unavailable" with a reason, never `fallow`.
- **Primary flow:** select field -> read the zone list -> `Harvest all zones` -> review the plan and skips -> confirm -> read the per-zone receipts -> act on any skipped zone from the notice.

## Data and server needs

- Type the field `zones` array in `TurnContext` (currently `fields: readonly unknown[]`, `protocol.ts:1191`) as `{ id, acres, cropId, stage, daysInStage, status, gddAccrued, gddTarget, plantedDay }`.
- Publish `committedZones` and per-zone settlement ids on `WorkOrderObservation` (`observe.ts:1651`) so the UI can show settle-once state and link a repeat to the receipt.
- Add a `zonePlan` preview payload for plant/harvest: `{ fieldId, verb, rows: [{ zoneId, acres, action: 'apply'|'skip', reason }], totalAcres, mixedField: boolean }`, computed by the existing `planPlantFanout`/`planHarvestFanout`.
- Forward `notices` (`observe.ts:1831`) so the mixed-field notice can be shown in the briefing.
- Add zone rows to `get_field_status` consumers in the dashboard, or reuse the existing `include_zones` output (`observability.ts:525`) through a desk projection rather than raw details.
- Keep settlement math engine-owned; the UI displays receipts and sums, and every total must be derivable from the receipts.

## Accessibility

- Zone states use an icon plus a word, never colour alone.
- The plan is a table with skip reasons in plain language and a summary line; keyboard moves row by row and reads each reason.
- Receipt amounts carry units and tabular figures.
- Reduced motion: no field-wide sweep; zones update individually with a static chip change.
- "Fanout" is explained on first use as "do the same job in every zone" through the glossary.

## Player mental model and learnability

- **Prerequisites:** the student knows a field can hold zones with different crops.
- **Likely misconception:** "Harvest all harvests everything in the field." The plan lists the skips and the notice repeats them after commit.
- **First success:** planting every empty zone in one confirmation.
- **Teaching order:** zone list, fanout plan, mixed-field notice, settlement receipt.
- **Safe practice:** a practice field; the plan preview is not a commitment and can be closed without booking.

## Usability risks

- **A zone is skipped silently** - prevention: the plan's skip rows and the mixed-field notice before confirm; recovery: act on the skipped zone from the notice.
- **Settlement double-counts** - prevention: a `settled` badge and the idempotent `committedZones` receipt; recovery: open the existing receipt.
- **Trust risk: the field total disagrees with the zone receipts** - prevention: totals are derived from receipts and the evidence card reconciles them; recovery: file a finding from the mismatch row.
- **A different-crop zone is mistaken for ready** - prevention: the crop chip appears in the plan; recovery: filter the list by ready state.

## Emotional experience and pacing

- **Before:** pride in a varied patchwork field.
- **During:** reviewing the plan and understanding each skip.
- **After:** satisfaction from the receipts; mild annoyance at a skip, with a clear next step.
- **Peak and ending:** the full-field plan executing once is the peak; the ending is a settled field with no double counts. Remove the fear of missing a zone.

## Juice and feedback moments

- **Plan fans out** (level 1): zone rows tick in order; reduced motion: instant; sound: none.
- **Mixed notice** (level 2): skipped zones get an amber chip with a reason; reduced motion: static; sound: one gentle note, opt-in.
- **Settlement receipt** (level 2): each zone's receipt stamps and the total adds up; reduced motion: static; sound: a paper stamp, opt-in.
- **All zones settled** (level 3): a full-field seal; reduced motion: static seal; sound: a warm chime, opt-in.

## Open questions

- Should a mixed field be one action or require per-zone choices?
- How prominent should skip reasons be before they become noise?
- Is a settlement id useful to students, or only to support?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The fanout plan lists every zone with an action or a skip reason before commit.
- [ ] Each planted zone advances exactly once per tick; none double-steps.
- [ ] Each zone settles at most once, and a repeat shows the existing receipt.
- [ ] A skipped zone is visible in the notice and the journal.
- [ ] Zone crop state is shown per zone, not only as a field total.
- [ ] Unavailable zone state is labelled, never shown as fallow.
- [ ] Evidence rows are pass, fail or unavailable.

## Core dependencies (out of scope)

- The zonal crop lifecycle, fanout planning and settlement are engine-owned (`crop-zones.ts`, `zone-fanout.ts`, `crop-zone-commit.ts`).
- Zone geometry, strip assignment and per-zone completion are engine-owned (`field-zones.ts`, `grid-tick.ts`).
- Acreage and headland rules are engine-owned; the UI only reconciles the totals the engine publishes.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-03-observability-operations-spatial.md`.
- **Delivered since the report** (wave run, per the area plan): notices/domains/capacity/cash-flow/spatial projections, Farm Desk shell, Zone Board with quality, Work Orders desk with coverage receipt, Grid telemetry drawer, Day Clock/sleep dialog, Night desk, spatial evidence card.
- **Still open:**
  - `src/_astro/src/game/view-model.ts:130` `fieldTiles` keeps only id, label, crop, stage and acres, so the zone array already published at `observe.ts:3721` never reaches the map or the field card.
  - `src/_astro/src/components/game/field-desk.tsx:98` `scalarEntries` recurses only plain objects (`:120`), so `zones` (an array) contributes nothing; the field hints at `:160` cannot show per-zone state.
  - `src/_astro/src/components/game/action-dialog.tsx:202` hides any optional argument behind the Expert JSON editor; a student has no zone picker, no per-zone row and no skip reason before pressing `Do it`.
  - The fanout plan is computed at commit time (`registry-work-orders.ts:292` `headlineSkips`), so the first time a student learns a zone will be skipped is after the work is booked.
  - `src/farmbench/engine/observe.ts:1651` `WorkOrderObservation` omits `committedZones`, so the UI cannot show which zones settled or link a repeat to the existing receipt.
  - No component renders a settlement receipt per zone; `ZonedHarvestSettlement` travels as a tool envelope detail and is shown as an unlabelled `key: value` list in the journal.
  - `src/_astro/src/game/glossary.ts` has no "zone" or "fanout" entry, so the first-use explanations have no home.
  - The AI cockpit job view (`AIScreen.tsx:735`) shows day and phase only; no fanout plan, skipped zones or settlement ids.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
