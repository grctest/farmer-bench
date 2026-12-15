# Realism zones, grid and individual livestock - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/06-realism-v1-deep-detail-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Needs core work - the zone board and grid telemetry already expose real per-zone values and unit-labelled scales, but the core has a single `realism_v1` ruleset with no standard mode to compare against, individual livestock detail is never projected to the UI, and the zone order form is still a comma-separated list.

## What the prompt asks for

- The ruleset is chosen clearly: an unknown ruleset is rejected with the valid choices named, and standard runs are identical with or without the realism code present.
- Zones are observable: zone detail and grid status answer what a zone's soil, coverage and yield look like, with the resolution stated.
- Work covers zones exactly: a zone order covers exactly its zones, respects the mask and run caps, and labels any legacy field-coverage fallback.
- Zone commits reconcile: the per-zone effect composes to the whole-field effect, agreeing to the cent.
- Livestock detail is paged: individuals are shown when asked, never dumped unbounded, and the cap is explained when a page is truncated.
- Night ticks are ordered, and a system-set divergence is refused rather than silently changing the physics.
- Snapshots replay exactly, and NAV or score comparisons are made within one ruleset only.
- Every figure carries its unit (m resolution, ha area, % factor), and missing values read "not available under this ruleset", never zero.

## Current UX support

Legend: yes = the mode has a player-facing surface with the evidence behind it; partial = some of it exists; no = nothing player-facing exists.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Choose a ruleset, reject an unknown one | no | no | partial | Badge only (`farm-summary.tsx:277-283`); core has one literal (`advanced-systems-state.ts:17-18`) |
| Zone inspection (soil, coverage, yield) | partial | partial | partial | Zone Board `field-desk.tsx:721-830`; `get_zone_detail` (`observability.ts:1227-1232`); grid drawer `grid-telemetry.tsx:314-470` |
| Grid status: resolution, cells, LOD, shards | partial | partial | partial | `grid-telemetry.tsx:38-92`, `:404-470`; `get_grid_status` (`grid.ts:138-144`) |
| Zone work order covers exact zones | partial | partial | no | `resolveZoneRequest` (`registry-work-order-zones.ts:66-140`); UI renders a free list (`action-catalog.ts:2246-2273`) |
| Zone effect reconciles to field effect | partial | partial | no | Committed zones on work orders (`field-desk.tsx:586-590`); per-zone quality `grid-telemetry.tsx:498-525`; no composition check |
| Individual livestock, paged with cap | no | no | no | Herd page only (`animals-desk.tsx:1780-1900`); engine supports `individual` (`livestock-cohorts.ts:4-11`) |
| Tick refusal card for divergence | no | no | no | `runTick` throws on a system-set mismatch (`tick.ts:81-97`, `:127-163`) |
| Comparison within one ruleset | partial | partial | partial | Compare warns on mixed rulesets (`CompareScreen.tsx:130-149`); run detail shows ruleset (`RunDetail.tsx:288`) |
| Legacy fallback labelled | partial | partial | no | Zone board names unavailable values (`field-desk.tsx:830`); no fallback label on an order |
| Units on every number | partial | partial | partial | Acres, %, GDD in the zone board; `cellM` m in the grid table; no unit chips on order inputs |

## Gaps

- There is no ruleset choice to make. `RulesetId` is the single literal `'realism_v1'` and the source says "no legacy standard mode remains" (`src/farmbench/engine/state/advanced-systems-state.ts:17-18`); the run header only prints the id (`farm-summary.tsx:277-283`).
- Ruleset provenance can disagree with the session view. The view reads `runConfig.rulesetId` (`src/_elysia/app/src/sessions/manager.ts:640-673`) while provenance hardcodes `realism_v1` (`manager.ts:1238`, `:1263`, `src/farmbench/runner/run-provenance.ts:59-67`).
- The zone order control is the exact anti-pattern the prompt names: `zones` is an array of strings or objects up to 256 items (`src/farmbench/tools/input-schema-fallbacks.ts:1807-1819`), but `entityOptions` has no `zones` entry, so it renders as a `list` with the placeholder "Comma-separated values" (`action-catalog.ts:2246-2273`).
- There is no zone map. The Zone Board is a table (`field-desk.tsx:721-830`) and the only FarmMap is a schematic field grid on the Manual screen with no zones (`components/play/farm-map.tsx:56-120`).
- No reconciliation receipt. The work order records committed zones, but the dialog never shows per-zone factors beside the field total with a check chip.
- Individual livestock has no view. The engine supports `herd | cohort | individual` (`livestock-cohorts.ts:4-11`, `livestock-detail-tick.ts`) but the herd page only renders herd-level sections (`animals-desk.tsx:1780-1900`); nothing pages individuals or states a cap.
- A tick divergence is a thrown `TypeError` (`tick.ts:143-163`), not a player-facing card with the system names and a report action.
- The comparison warns but does not refuse. `CompareScreen.tsx:130-149` prints "mixed rulesets ... descriptive only" while the chart still draws both runs.
- Legacy fallback is invisible on the order: the engine resolves zone scope or falls back to acres (`registry-work-order-zones.ts:1-15`), but the action result does not label which path was taken.
- The Zone Board disappears entirely when a field publishes no zone rows (`field-desk.tsx:731`): a field with a grid but no zones gets no explanation, while the grid board itself at least says "No grid has been allocated yet" (`grid-telemetry.tsx:373-375`).

## Proposed UX

Keep the Land and Field desks; deepen them in place rather than adding a GIS desk.

- **Run setup (one card):** the ruleset as a labelled readout - "Ruleset: Realism v1" with a one-line "what it changes" (1 m grid, zones, individual livestock) and, if the core ever offers standard, a two-choice radio with the parity note. Never show a choice the engine cannot honour.
- **Zone view (Land desk, list-first):** a field selector, then a zone list - each row with label, acres, stage, settled quality and status - and an inspector on selection. A secondary schematic strip map (zone rectangles sized by acres, shaded by the chosen measure with a legend and patterns) sits above the list, not instead of it.
- **Grid status chip (Field card):** resolution, cells represented, whether it is a full grid or a run-length summary, and the LOD state; a degraded field says why in words.
- **Zone order dialog:** a multi-select of zones grouped by field with a "select all covered" toggle, the selected count ("3 of 12 zones · 18.4 of 40 ac"), disabled zones with "outside the coverage mask" or "over the run cap", and a preview showing covered zones highlighted, the remainder hatched, per-zone factors beside the field total, and a reconciliation chip.
- **Individual herd disclosure:** on the herd page, an "Individuals" section with a paged table (page size 25 / 50 / 100, default 50), a footer "showing 50 of 312 - capped", filters by pen or status, and one row per animal with its tag and one key trait. Export and filter sit beside the pager.
- **Divergence card:** a calm amber card when a tick refuses: "The tick ran with a different set of systems than the canonical order. The run stopped instead of changing the physics." with the system names and a report action.
- **Comparison view:** keep the mixed-ruleset warning, add a "not ranked" chip, and show each run's ruleset in its header.

## Data and server needs

- A ruleset choice on session creation with runtime validation that names the valid choices; today the type admits only one value (`advanced-systems-state.ts:17-18`).
- A per-animal projection with pagination, total count and cap, built from the detail tick's per-head table (`livestock-detail-tick.ts`); the herd page has nothing to page today.
- `zones` options in `entityOptions` for the zone-scoped work-order inputs, so the control can be a multiselect of "Zone B - 6.2 ac - sandy loam" instead of free text (`entity-options.ts:171-190`).
- Per-zone factors and the whole-field total on the work-order result, plus the mask/run-cap state, so the receipt can reconcile rather than assert.
- A labelled legacy-fallback flag on the order result (`registry-work-order-zones.ts` resolves it but does not report it).
- The tick refusal payload (system names, expected set) surfaced as an error code instead of a thrown `TypeError` (`tick.ts:127-163`).
- Snapshot ids and hashes for comparison, already available through `history-desk.tsx:443-510`.
- Redaction: no grid raster, animal ids beyond visible tags, or seed values on the player surface.

## Accessibility

- Keyboard path through the zone map (the list is the accessible alternative), the herd pages and the comparison view; the pager responds to Page Up/Down and arrow keys at its ends.
- Status is icon + text + colour; the zone legend uses labels and patterns as well as colour.
- Units are always shown: metres for resolution, hectares for area, percent for factors.
- Reduced motion: the zone overlay fades in once; no sweeping grid animations.
- Large tables are paged and summarized rather than dumped; the herd footer always states cap and total.
- At 360 px the zone view falls back to the list with no horizontal overflow, herd rows collapse to tag plus one trait, touch targets are 44 px, and axe is clean on the zone order dialog.

## Player mental model and learnability

- **Prerequisites:** a field is not uniform, a herd is made of animals, and a ruleset changes the simulation.
- **Likely misconception:** realism makes the game "more accurate so the numbers should match" the standard run. The correction: numbers are comparable only within one ruleset, and the standard run stays bit-identical if it exists.
- **First success:** inspect one zone, issue a zone order, and see the zone effect compose to the field total.
- **Teaching order:** ruleset readout -> grid status -> zone inspection -> zone orders and reconciliation -> individual livestock -> snapshot comparison.
- **Safe practice:** a small field and a small herd in Practice mode; realism can be turned off without penalty if the core offers it.

## Usability risks

- **Realism numbers are compared with standard** - prevention: the run header and comparison refuse mixed rulesets; recovery: the reason is shown.
- **The grid is read as infinite detail** - prevention: resolution and cell count are always visible; recovery: the zone summary explains aggregation.
- **A herd page is read as the whole herd** - prevention: the cap and total are in the footer; recovery: filters and export.
- **A legacy fallback is invisible** - prevention: approximated coverage is labelled; recovery: the exact zones are listed.
- **A zone outside the mask is disabled with no reason** - prevention: each unavailable zone is listed with its reason; recovery: the "largest expressible order" button narrows the selection.
- **A paged herd is read as the whole herd** - prevention: the footer reads "showing 50 of 312 - capped", and the last page never shows a bare zero; recovery: filters and export are beside the pager.

## Emotional experience and pacing

- **Before:** curiosity, maybe a little awe at the detail.
- **During:** focus on the zone that matters, and the pleasure of the numbers agreeing.
- **After:** confidence that the detail is real and the standard run is untouched.
- **Peak and ending:** the peak is the zone effect reconciling to the field effect; the ending is a clean comparison view. Remove intimidation - the depth is opt-in and summarized.

## Juice and feedback moments

- **Zone overlay settles** (level 1): zones shade in once with the legend; reduced motion: instant; sound: none.
- **Zone effect reconciles** (level 2): per-zone factors and the field total align with a check chip; reduced motion: final numbers; sound: none.
- **Individual herd opens** (level 2): the first page settles with each animal's trait; reduced motion: static rows; sound: a soft barn bed, opt-in.
- **Tick refusal** (level 3, milestone): the run stops with a calm amber card, not a crash; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- How much zone detail should the Guided Farm show before it becomes a GIS tool?
- Are individuals the right mental model for students, or should cohorts be the default?
- What is the right way to explain "same seed, different ruleset, not comparable" when only one ruleset exists?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] An invalid ruleset is rejected with the valid choices named.
- [ ] A standard run with realism code present hashes identically to one without.
- [ ] Zone coverage is exact or explicitly labelled as a fallback.
- [ ] The per-zone effect and the whole-field effect are shown together and agree.
- [ ] A herd page always states its cap and total.
- [ ] A system-set divergence stops the run with the names, never changes physics silently.
- [ ] A comparison across rulesets is refused with a reason.
- [ ] No zone id, animal id, grid key or raw tool name appears on a player surface; zones are picked by label and area, animals by tag.
- [ ] Every number carries its unit (m, ha, %) and every list is bounded: the herd footer states cap and total, and the zone selection states how many of how many zones are chosen.
- [ ] The per-zone factors and the whole-field total are shown before confirm and again on the receipt with a reconciliation check.
- [ ] A missing value under realism reads "not available under this ruleset", and a standard run's figures are never shown beside realism's as if comparable.
- [ ] The zone order dialog and herd page are keyboard-complete, 360 px overflow-free, and axe-clean.

## Core dependencies (out of scope)

- Grid kernels, sharding, level-of-detail and coverage masks are engine spatial authority; the UI displays summaries and never recomputes the grid.
- Zone commit factors are engine math; the UI shows them (`crop-zone-commit.ts`).
- Livestock detail caps, SEIR spread and EPD expression are engine authority; the UI pages and displays (`livestock-detail-tick.ts`).
- Canonical system order and the divergence guard are tick authority; the UI can only report the refusal (`tick.ts:143-163`).
- The standard-versus-realism duality is core design: today `RulesetId` admits only `realism_v1` (`advanced-systems-state.ts:17-18`), so a ruleset chooser or a standard run is not a frontend task.
