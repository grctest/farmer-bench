# Realism v1 deep detail - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/06-realism-v1-deep-detail-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported, with a hard core boundary.** The current web client reads and labels the grid honestly: `gridFieldRows` projects `cellM`, `cells`, LOD degradation and settled per-zone quality (`src/_astro/src/components/game/grid-telemetry.tsx:40-67,98-169`), `GridTelemetryBoard` shows only fields with a live or settled grid and names its own boundary (`grid-telemetry.tsx:316-354`), and the coverage receipt reports per-zone worked share, persisted `coverageRuns` and the engine's `invariants` verdict (`src/_astro/src/components/game/coverage-receipt.tsx:9-35,39-75,91-128`). But there is no ruleset choice - the run header only prints `rulesetId` (`farm-summary.tsx:273-282`) - zone-scoped work still renders as "Comma-separated values" (`action-catalog.ts:2296-2297,2489-2491`) because `entity-options.ts` has no `zones` builder, no per-zone-factor-to-field-total reconciliation receipt, no paged individual livestock view, and no player-facing tick-divergence card. The detail is legible in the Grid drawer; it is not yet actionable through zone orders.

## What the prompt asks for

- The ruleset is chosen clearly: an unknown ruleset is rejected with the valid choices, and a standard run is bit-identical with or without realism code.
- Zone detail and grid status answer soil, moisture, coverage and yield with the resolution stated.
- A zone work order covers exactly its selected zones, respects the mask and run caps, and labels any legacy field-coverage fallback.
- Per-zone effects compose to the whole-field effect and agree to the cent.
- Individual livestock are shown paged when asked, never dumped unbounded, with the cap explained.
- Night grid/detail ticks run in canonical order; a system-set divergence is refused, not silently applied.
- Grid snapshots and deltas replay exactly; NAV and score compare only within a ruleset.
- Controls are pickers not ids: zones chosen by label and area, animals by tag, page size 25/50/100.
- Every figure carries its unit (m, ha, %) and a missing value reads "not available under this ruleset", never zero.
- Accessibility: keyboard zone list alternative, labelled patterns in the legend, 360 px fallback to the list, 44 px targets, axe-clean zone-order dialog.

## Current UX support

Legend: **yes** = a player-facing surface reads the engine value; **partial** = reachable but generic, hidden, or only after the fact; **no** = absent from that surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Ruleset shown / chosen, unknown rejected | partial | no | partial | `farm-summary.tsx:273-282` prints `rulesetId`; no picker, no valid-choice list |
| Zone detail (soil, coverage, quality) | partial | partial | partial | `grid-telemetry.tsx:117-118` settled `qDayByZone`; `zoneQualityLookup` `:170-175`; no per-zone soil inspector |
| Grid status resolution, cells, LOD | yes | partial | partial | `grid-telemetry.tsx:40-67,98-169`; `layerGroups` `:237`; `GridTelemetryBoard` `:321-354` |
| Zone map with a list alternative | partial | partial | no | Grid drawer is a table with zone strips (`grid-telemetry.tsx:11-30`); no zone map on the farm board |
| Zone work order as a real multi-select | no | partial | no | `action-catalog.ts:2296-2297` "Comma-separated values"; no `zones` in `entity-options.ts:171-424` |
| Coverage exact / fallback labelled | partial | partial | no | `coverage-receipt.tsx:91-128` names cap fallbacks and invariant failure; order result does not label path |
| Per-zone effect reconciles to field total | partial | no | no | Per-zone quality in `grid-telemetry.tsx:117-118`; no side-by-side factor/total check chip |
| Individual livestock paged with a cap | no | no | no | Herd view remains aggregate; no per-animal projection in the client |
| Tick divergence refused with names | no | no | no | No player-facing divergence card; `integrity-desk.tsx:1038-...` is a *diff* log, not a system-set refusal |
| Comparison refuses mixed rulesets | partial | partial | partial | `evidence-card.tsx:151-171` says the five-row summary is not the publication seam; no hard refusal on a compare picker |
| Units on every number | partial | partial | partial | `grid-telemetry.tsx:224` `layerUnit`; `coverage-receipt.tsx:9-35` acres/percent; order inputs lack unit chips |
| Missing value "not available under this ruleset" | partial | partial | partial | `grid-telemetry.tsx:195` "Not published - GridWorld carries no id"; `coverage-receipt.tsx:126-128`; no ruleset-qualified copy |
| Snapshot / hash evidence | partial | partial | partial | `history-desk.tsx:569-651` commits with day/phase/tick; `evidence-card.tsx:464-...` seed as digest |

## Gaps

- **No ruleset choice exists on the player surface.** `Hud` prints `context.session.rulesetId` in a badge inside Run details (`farm-summary.tsx:273-282`); there is no two-choice radio, no rejection copy, and no "standard is unchanged" promise. Whether a standard mode exists at all is a core design question, not a frontend one.
- **Zone order is the exact anti-pattern the prompt names.** `action-catalog.ts:2296-2297` assigns `kind: 'list'` with placeholder "Comma-separated values" when no curated option exists, and `:2489-2491` tells the player to "Enter a comma-separated list." `entity-options.ts:171-424` builds options for fields, machines, lots, sources and slots but never `zones`.
- **No reconciliation receipt.** `coverageReceiptRows` reports zone progress and `coverageRuns` (`coverage-receipt.tsx:39-75`); `coverageMapState` can say "Map simplified - over N coverage runs" (`:91-128`), but nothing places per-zone factors beside a whole-field total with a check chip.
- **The zone map is a table.** `GridTelemetryBoard` is a labelled table with zone strips (`grid-telemetry.tsx:11-30,321-354`); `farm-board.tsx` has no zone overlay. The list is de facto the accessible alternative, but the schematic map the prompt asks for is absent.
- **No individual livestock view.** The client receives herd/cohort aggregates; there is no paged per-animal projection, no "showing 50 of N - capped" footer, and no tag-based picker.
- **No tick-refusal card.** A system-set divergence is engine authority; the Integrity desk's divergence log shows diffs (`integrity-desk.tsx:1038-...`) but no calm amber card naming the expected and actual system sets.
- **Mixed-ruleset comparison is described, not refused.** `evidence-card.tsx:151-171` correctly says its artifact rows "are not the publication seam" and the badge says only what the run record proves; there is no compare picker that disables the other ruleset with a reason.
- **Missing values are honest but not ruleset-qualified.** `grid-telemetry.tsx:195` and `coverage-receipt.tsx:126-128` say "Not published" with a reason, which is the right pattern; the prompt's exact copy "not available under this ruleset" is not used, and no zero-substitution was found in these readers.

## Proposed UX

Deepen the Land/Field and Animals desks rather than adding a GIS desk.

- **Run header card:** a labelled readout "Ruleset: <name>" with one line on what changes (1 m grid, zones, individual livestock) and, only if the server offers a real choice, a two-choice radio with the parity note "standard stays identical with this code present". Never show a choice the engine cannot honour.
- **Zone view (list-first):** field picker, then a zone list - each row label, area with `ha/ac` unit chip, stage, settled quality and status - with a schematic strip map above it sized by area, shaded by the chosen measure, with a legend using labels and patterns as well as colour. `zoneQualityLookup` (`grid-telemetry.tsx:170-175`) already supplies the quality values.
- **Grid status chip (Field card):** resolution in m, cells represented, full grid vs run-length summary, LOD state and warning (`grid-telemetry.tsx:113-115`); a degraded field says why in words.
- **Zone order dialog:** a multi-select of zones grouped by field, a "select all covered" toggle, "3 of 12 zones · 18.4 of 40 ac", zones outside the mask or over the cap listed disabled with their reason, and a preview where covered zones are highlighted and the remainder hatched. The confirm block shows per-zone factors beside the field total and a reconciliation chip; the receipt repeats it. This replaces the comma-separated fallback at `action-catalog.ts:2296-2297`.
- **Individual herd disclosure:** an "Individuals" section with a paged table (25 / 50 / 100, default 50), footer "showing 50 of 312 - capped", filters by pen/status, one row per animal by visible tag and one key trait, export beside the pager.
- **Divergence card:** a calm amber card - "The tick ran with a different set of systems than the canonical order. The run stopped instead of changing the physics." - with both system sets named and a report action.
- **Comparison view:** keep the honest "not the publication seam" note (`evidence-card.tsx:151-171`), add a `not ranked` chip, and disable the other ruleset's runs in the picker with the reason.

Primary flow: ruleset readout → grid status → zone list → zone order preview → reconciled receipt → individual herd → same-ruleset comparison.

## Data and server needs

- A ruleset choice on session creation with validation that names the valid choices; today the header only has an id (`farm-summary.tsx:273-282`).
- A `zones` option builder in `entity-options.ts` so the work-order input becomes a picker of "Zone B - 6.2 ac - sandy loam" instead of free text (`action-catalog.ts:2296-2297`).
- Per-zone factors and the whole-field total on the work-order result, plus the mask/run-cap state and a legacy-fallback flag.
- A per-animal projection with page size, total and cap, built from the detail tick's per-head table; nothing is paged today.
- A tick-refusal payload (expected and actual system sets) surfaced as a code rather than a thrown internal error.
- Snapshot ids and hashes for comparison; `history-desk.tsx:569-651` already commits them with day/phase/tick.
- Redaction: no cell raster, no animal ids beyond visible tags, no raw seed; follow the digest pattern in `evidence-card.tsx:464-...`.

## Accessibility

- Keyboard path through the zone list (the accessible alternative to the map), the herd pager and the comparison; the pager responds to Page Up/Down and arrow keys at its ends.
- Status is icon + text + colour; the zone legend uses labels and patterns, never colour alone (`coverage-receipt.tsx` bands, `work-window-strip.tsx:44-68` shows the same role="img"+text pattern).
- Units always shown: metres for resolution (`grid-telemetry.tsx:224`), hectares/acres for area, percent for factors.
- Reduced motion: the zone overlay fades in once; no sweeping grid animations. `juiceClass('guided','attention')` adds `fb-pulse-dot` at level 2 and celebrate at 3 (`juice.ts:18-33`); decision surfaces stay at level 1.
- Large tables are paged and summarized; the herd footer always states cap and total.
- At 360 px the zone view falls back to the list with no horizontal overflow, rows collapse to label plus one trait, controls are 44 px, and axe is clean on the zone-order dialog.

## Player mental model and learnability

- **Prerequisites:** a field is not uniform, a herd is made of animals, and a ruleset changes the simulation.
- **Likely misconception:** realism is "more accurate, so the numbers should match a standard run." The correction is the run header and comparison: numbers are comparable only within one ruleset; what standard does with or without the code is a core fact the UI cannot invent.
- **First success:** inspect one zone in the grid drawer, issue a zone order, and see the zone effect compose to the field total on the receipt.
- **Teaching order:** ruleset readout → grid status → zone inspection → zone orders and reconciliation → individual livestock → same-ruleset snapshot comparison.
- **Safe practice:** a small field and herd in Practice mode; realism can be switched off without penalty only if the core offers that choice.

## Usability risks

- **Realism numbers compared with standard** - prevention: the header and compare picker refuse mixed rulesets with a reason; recovery: the nearest same-ruleset run is offered.
- **The grid is read as infinite detail** - prevention: resolution and cell count stay visible (`grid-telemetry.tsx:102-115`); recovery: the zone strip allocation explains aggregation.
- **A paged herd is read as the whole herd** - prevention: the footer states cap and total; recovery: filters and export sit beside the pager.
- **A legacy fallback is invisible** - prevention: `coverageMapState` already names a cap simplification (`coverage-receipt.tsx:91-128`); carry that flag onto the order receipt.
- **A zone outside the mask is disabled with no reason** - prevention: each unavailable zone lists "outside the coverage mask" or "over the run cap"; recovery: a "largest expressible order" button narrows the selection.
- **A missing value reads as zero** - prevention: keep the "Not published - reason" pattern (`grid-telemetry.tsx:195`); never substitute 0 for an unpublished quality.

## Emotional experience and pacing

- **Before:** curiosity, a little awe at the detail, tempered by an honest statement of the resolution.
- **During:** focus on the zone that matters and the pleasure of the numbers agreeing to the cent.
- **After:** confidence that the detail is real and that the standard run is untouched.
- **Peak and ending:** the peak is the zone effect reconciling to the field effect; the ending is a clean same-ruleset comparison. Remove intimidation - the depth is opt-in and summarized in a list first.

## Juice and feedback moments

- **Zone overlay settles** (level 1): zones shade in once with the legend; reduced motion: instant; sound: none.
- **Zone effect reconciles** (level 2): per-zone factors and the field total align with a check chip; reduced motion: final numbers; sound: none.
- **Individual herd opens** (level 2): the first page settles with each animal's tag and trait; reduced motion: static rows; sound: soft barn bed, opt-in.
- **Tick refusal** (level 3, earned finding): a calm amber card with both system sets, never a crash; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- How much zone detail should Guided Farm show before it becomes a GIS tool - and should the grid drawer stay the expert layer?
- Are individuals the right mental model for students, or should cohorts remain the default with individuals behind a disclosure?
- With no player-facing standard choice today, how do we explain "same seed, different ruleset, not comparable" without inventing a mode?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation (`action-dialog.tsx:492-588`).
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] An invalid ruleset, if offered, is rejected with the valid choices named.
- [ ] Zone coverage is exact or explicitly labelled as a fallback (`coverage-receipt.tsx:91-128`).
- [ ] Per-zone effects and the whole-field total are shown together and agree on the receipt.
- [ ] A herd page always states its cap and total; no unbounded table is rendered.
- [ ] A system-set divergence stops the run with both sets named, never silently.
- [ ] A comparison across rulesets is refused with a reason.
- [ ] No zone id, animal id, grid key or raw tool name is the primary label; zones are picked by label and area, animals by tag.
- [ ] Every number carries its unit (m, ha, %) and each list states how many of how many are shown.
- [ ] A missing value reads "not available under this ruleset" and is never shown as zero.
- [ ] The zone-order dialog and herd page are keyboard-complete, 360 px overflow-free and axe-clean.

## Core dependencies (out of scope)

- Grid kernels, sharding, level-of-detail and coverage masks are engine spatial authority; the UI displays summaries (`grid-telemetry.tsx:40-67`, `coverage-receipt.tsx:9-35`) and never recomputes the grid.
- Zone commit factors and whole-field reconciliation math are engine authority; the UI shows them.
- Livestock detail caps, SEIR spread and trait expression are engine authority; the UI pages and displays.
- Canonical system order and the divergence guard are tick authority; the UI can only report a refusal payload the server publishes.
- A standard-versus-realism ruleset choice is a core design/server contract; today the client has only a `rulesetId` badge (`farm-summary.tsx:273-282`), so a chooser cannot be built in the frontend alone.
