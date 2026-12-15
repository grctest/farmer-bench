# Zone-observability-settlement farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/spatial/10-zone-observability-settlement-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine already fans whole-field plant and harvest across zones with per-zone skip lines and idempotent commit bits (`zone-fanout.ts:199-350`, `zone-commit.ts:66-96`), and the dashboard shows a per-zone Zone board and a coverage receipt (`field-desk.tsx:725-990`, `coverage-receipt.tsx:181-327`), but there is no fanout plan dialog, no mixed-field notice before confirm and no per-zone settlement receipt.

## What the prompt asks for

- Each zone's acres, crop, stage and state visible before the player acts.
- Plant and harvest plans that enumerate every zone with no omission and no duplicate.
- A visible mixed-field notice when a zone is skipped or holds a different crop, never a silent skip.
- Each intended zone planted exactly once, advanced once per tick, and harvested once.
- Idempotent settlement: a repeat shows the existing receipt instead of counting again.
- A per-zone plan preview with actions or skip reasons, the total acreage, seed units and crew cost before Confirm.
- A seed picker with crop, stock and units, and a plan filter ("All", "will act", "skipped") with counts.
- Per-zone receipts with a settle-once id, and a double-settle guard linking to the existing receipt.
- A Season report Zone lifecycle evidence card with pass, fail or unavailable rows.
- Manual per-zone pickers and an AI job view with the fanout plan, skipped zones and settlement ids.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Zone acres, crop, stage, state before acting | partial | partial | no | Zone board reads observation zones (`field-desk.tsx:557-655`) and shows stage, GDD, status, quality; `crop` is not a column (`field-desk.tsx:758-796`) |
| Per-zone plan enumerating every zone | no | partial | no | The engine plans per zone (`zone-fanout.ts:199-273`, `:276-350`) and the tool schema accepts `zoneId`/`zones[]` (`field-work.ts:226-281`), but the action dialog only claims curated extras (`action-catalog.ts:2615-2628`) |
| Mixed-field notice | no | partial | no | The engine returns `MIXED_FIELD_USE_ZONE_TOOL` with skip reasons (`zone-fanout.ts:155-169`); `language.ts` has no copy for it (only `CONTROL_ZONE_BLOCK` at `:65-66`) |
| Plant once / advance once / harvest once | partial | partial | no | Commit bits are idempotent (`zone-commit.ts:75-77`, `work-orders.ts:1399-1402`); the player sees only a `committed` badge per zone (`field-desk.tsx:836-840`) |
| Settlement is idempotent with an existing receipt | partial | partial | no | Zoned harvest settles per zone (`crop-zone-commit.ts:316-700`) and a recompute is a no-op (`zone-commit.ts:72-77`); no receipt with an id is surfaced |
| Plan preview with totals before Confirm | no | no | no | Generic dry-run exists for tools that accept it (`action-catalog.ts:2651`), but no zone plan rows or totals are rendered |
| Seed picker with stock and units | partial | partial | no | Plant dialog has seed units and variety hints (`action-fields.ts:519-543`); no zone-aware picker |
| Filter the zone plan by acted/skipped | no | no | no | No filter control exists |
| Per-zone settlement receipt and double-settle guard | no | no | no | No receipt component; the zone board shows a commit badge only (`field-desk.tsx:836-840`) |
| Season report Zone lifecycle evidence | partial | partial | no | The spatial recap has a `Zone strips` row and a `Burn threshold` row (`season-recap.ts:707-723`, `:739-753`), not a lifecycle card |
| Zone alerts with cause chains | partial | partial | no | `buildZoneAlerts` exists (`zone-observability.ts:544-607`) but is reachable only through `get_zone_alerts` (`observability.ts:1529-1551`), a button on the Field desk (`field-desk.tsx:657-658`, `:1012-1020`) |

Legend: yes = the mode can do this today; partial = a fragment exists but not the player-facing requirement (a raw tool read counts as partial); no = nothing in that mode.

## Gaps

- No fanout verbs. The Guided Farm catalog offers `Plant a crop` and `Harvest a field` (`action-catalog.ts:153-163`, `:259-268`); neither is presented as "Plant all zones" or "Harvest all zones", and the zone args never reach the dialog's input list because only `extraInputs` and curated fields are claimed (`action-catalog.ts:2615-2628`).
- No plan dialog. There is no row-per-zone preview, no skip-reason list, no totals footer and no filter. The engine's `headlineSkips` ordering (`zone-fanout.ts:172-178`) is never shown to a player.
- No mixed-field notice copy. `language.ts` maps only `CONTROL_ZONE_BLOCK` (`:65-66`); the `MIXED_FIELD_USE_ZONE_TOOL` message arrives as a raw engine string.
- No settlement receipt. The `committed` badge (`field-desk.tsx:836-840`) records that a zone committed, but not the amount, quality or a settle-once id, and a repeat gives no "already settled today" state.
- Zone alerts are buried behind a tool button and their `causeChain`, `requires` and `enablingTool` fields (`zone-observability.ts:473-491`) are not rendered; the generic alerts feed in the journal is a different projection (`journal-panel.tsx:488-537`).
- The Zone board has no crop column and defaults a missing acreage to `0` (`field-desk.tsx:606-609`), so a zone with unpublished acres reads as zero rather than unavailable - the opposite of the prompt's "never shown as fallow".
- Bounded projections truncate silently: `zoneQualityMap` sorts and slices to `MAX_DESK_ARRAY` (`observation.ts:3840-3850`), so a zone past the cap reads "not settled" (`field-desk.tsx:843-845`) with no disclosure.
- No per-zone NAV or value line in the game; `zoneGrowingLines` exists engine-side (`zone-observability.ts:137-247`) but the dashboard shows only the field-level NAV.

## Proposed UX

- **Field card zone list (selected field):** rows of zone, acres, crop chip, stage with days in stage, and state ("planted", "ready", "fallow", "different crop"), reading from the Zone board data with a crop column added.
- **Two verbs on the field action dock:** `Plant all zones` and `Harvest all zones`, enabled only when the field has zones. Each opens the same plan dialog.
- **Fanout plan dialog:** a table with one row per zone - `will plant`, `skip: already planted`, `skip: different crop`, `skip: still growing` - with a filter select (`All 6`, `Will act 3`, `Skipped 3`) and counts. A seed picker (crop, stock, unit) applies to every planted zone. The footer totals zones to act, acres, seed units and crew cost, repeats every skip reason, and Confirm is the only commit.
- **Mixed-field notice:** before Confirm, an amber strip: "2 zones will be skipped: B is already planted; D has a different crop." After the fanout, the same strip sits above the receipts with a `Do the skipped zones` button.
- **Settlement receipt:** per zone, amount, quality and "settled once, receipt #... on day 88"; a repeat shows "This zone is already settled today" with a link to the existing receipt.
- **Season report Zone lifecycle evidence card:** rows `Plan coverage`, `Plant`, `Advance`, `Harvest`, `Settlement`, each pass, fail or unavailable.
- **Primary flow:** select the field -> read the zone list -> `Harvest all zones` -> review the plan and skips -> Confirm -> per-zone receipts -> act on the skipped zones from the notice.

## Data and server needs

- Zone rows already flow through `ZoneView` (`protocol.ts:3559-3567`) and `ZoneRow` (`field-desk.tsx:510-536`); add `cropId`, `daysInStage` and an explicit `available: false` state so a missing value is never `0`.
- A fanout plan preview: call `plant_field`/`harvest_field` with `scope: 'all'` as a dry run (`field-work.ts:221-281`) and project `ZoneOutcomeLine[]` (`zone-fanout.ts:146-152`) as plan rows with totals.
- A settlement receipt projection per zone: `{ zoneId, receiptId, day, amount, quality, settledOnce }` from the zoned harvest settlement (`crop-zone-commit.ts:316-700`), plus the existing `committedZones` bits (`work-orders.ts:447-455`).
- Mixed-field notices mapped in `language.ts` beside `CONTROL_ZONE_BLOCK`, with per-code plain sentences for `ZONE_NOT_MATURE`, `ZONE_FAILED`, `ZONE_PHI_BLOCKED`, `ZONE_NOT_FOUND` and `MIXED_FIELD_USE_ZONE_TOOL`.
- Zone alerts from `get_zone_alerts` projected into the journal with `causeChain`, `requires` and `enablingTool` (`zone-observability.ts:473-491`).
- Disclose the bounded-array cap in the Zone board when `qDayByZone` is truncated.

## Accessibility

- Zone states use an icon and a word, never colour alone; each row's accessible name includes the zone, crop and action or skip reason.
- The plan is a table with plain-language skip reasons and a summary line; the filter is a labelled select with counts.
- Receipt amounts carry units and tabular figures.
- Reduced motion: no field-wide sweep; zone rows tick individually with a static fallback.
- "Fanout" is explained on first use as "do the same job in every zone".
- At 360 px the zone plan becomes one stacked card per zone with no horizontal overflow; plant and harvest buttons are 44 px.
- Axe-clean with the fanout dialog open; focus returns to the field action after close.

## Player mental model and learnability

- **Prerequisites:** the student knows a field can hold zones with different crops.
- **Likely misconception:** "Harvest all harvests everything in the field." The plan corrects it by listing the skips, and the notice repeats them.
- **First success:** planting every empty zone in one confirmation.
- **Teaching order:** zone list, fanout plan, mixed-field notice, receipt.
- **Safe practice:** a practice field; the plan preview is not a commitment.

## Usability risks

- **A zone is skipped silently** - prevention: the mixed-field notice and the plan; recovery: act on the skipped zone from the notice.
- **Settlement double-counts** - prevention: a settled badge and an idempotent receipt; recovery: show the existing receipt.
- **Trust risk: the total harvest count disagrees with the zone receipts** - prevention: totals derived from receipts; recovery: the evidence card.
- **A different-crop zone is mistaken for ready** - prevention: the crop chip in the plan; recovery: filter by ready state.
- **A missing acreage reads as zero** - prevention: an unavailable state, never 0; recovery: open the zone detail.
- **A settlement id reads as a raw engine id** - prevention: "settled once, receipt #... on day 88"; recovery: the id opens the receipt.

## Emotional experience and pacing

- **Before:** pride in a varied field.
- **During:** reviewing the plan and understanding the skips.
- **After:** satisfaction from the receipts, with a clear next step for any skip.
- **Peak and ending:** the full-field plan executing once is the peak; the ending is a settled field with no double counts. Remove the fear of missing a zone.

## Juice and feedback moments

- **Plan fans out** (level 1): zone rows tick in order; reduced motion: instant; sound: none.
- **Mixed notice** (level 2): skipped zones get an amber chip with a reason; reduced motion: static; sound: one gentle note, opt-in.
- **Settlement receipt** (level 2): each zone's receipt stamps and the total adds up; reduced motion: static; sound: a paper stamp, opt-in.
- **All zones settled** (level 3, milestone): a full-field seal; reduced motion: static; sound: a warm chime.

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
- [ ] Unavailable zone state is labelled, never shown as fallow or zero.
- [ ] Evidence rows are pass, fail or unavailable.
- [ ] The seed is chosen from a picker with crop, stock and units, and the plan filter shows counts for acted and skipped zones.
- [ ] The plan's deal (zones, seed units, crew cost, skip reasons) is visible before Confirm, and the fanout ends in per-zone receipts.
- [ ] No zone id, settlement id or tool name appears as a bare label on the field card; ids live in the receipt's detail line.
- [ ] At 360 px the plan has no horizontal overflow, action buttons are 44 px, and axe is clean with the dialog open.
- [ ] A test names the behaviour: harvesting a mixed field settles each ready zone once and a repeat shows the existing receipt.

## Core dependencies (out of scope)

- The zonal crop lifecycle, fanout planning and settlement are engine-owned (`engine/zone-fanout.ts`, `engine/crop-zone-commit.ts`).
- Zone geometry and per-zone completion are engine-owned (`engine/spatial/grid-tick.ts`, `engine/scheduler/zone-commit.ts`).
- Zones and variable-rate application are not available under Standard, and the UI must say so rather than imply them.
