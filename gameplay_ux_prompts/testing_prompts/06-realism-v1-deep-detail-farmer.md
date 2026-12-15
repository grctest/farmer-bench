# Realism_v1 deep-detail farmer - gameplay UX prompt

> Adapted from `prompts/testing_prompts/06-realism-v1-deep-detail-farmer.md`. Focus: the Guided Farm experience of playing the opt-in realism ruleset - sub-field zones, a 1 m grid, individual livestock - and seeing exactly how much of it is reachable.

## Player fantasy

You are the farmer who wants the field to be a real field: a corner that drains worse, a strip that dries first, a cow that is an individual with a history. The fantasy is *detail that stays legible*: the zones are visible when you zoom, the grid tells you the truth without dumping a spreadsheet, and the herd is deep without becoming an unbounded table. And the promise: if you switch realism off, your standard run is exactly the run it always was.

## Goals

- **The ruleset is chosen clearly**: an unknown ruleset is rejected with the valid choices; standard runs are identical with or without the realism code present.
- **Zones are observable**: zone detail and grid status answer what a zone's soil, coverage and yield look like, with the resolution stated.
- **Work covers zones exactly**: a zone-based work order covers exactly its zones, respects the mask and run caps, and falls back to legacy field coverage when it cannot be expressed.
- **Zone commits reconcile**: the per-zone effect composes to the whole-field effect the player would have seen without realism - the numbers agree to the cent.
- **Livestock detail is paged**: an individual-detail herd shows individuals when asked, never dumps an unbounded table, and the caps are explained when a page is truncated.
- **Night ticks are ordered**: grid and detail ticks run in the canonical order, and a system-set divergence is refused rather than silently changing the physics.
- **Snapshots replay**: grid snapshots and deltas replay exactly, and NAV or score comparisons are made within the ruleset only.

## Where it appears

- **Guided Farm:** the Land desk's Zone view (field map with a zone overlay), the Fields card's grid status chip, the Animals desk's individual view, and the Run setup card that chooses standard or realism.
- **Manual:** `get_zone_detail`, `get_grid_status`, the zone-scoped work-order form, and the livestock detail/paging controls - brief.
- **AI cockpit:** the ruleset in the run header, the zone and grid reads, the herd page with its cap, and any runTick refusal - brief.

## Core loop

1. **Notice** the ruleset badge and the resolution ("1 m grid, 4 zones on this field") on the field card.
2. **Choose** a zone to inspect, or a herd to open at individual detail.
3. **Confirm** a zone-scoped work order after a preview that shows which zones are covered and the expected per-zone effect.
4. **See** the result: the grid delta, the individual records, and the whole-field number that reconciles.
5. **Plan** the next pass knowing which zone is the bottleneck.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Choose a ruleset | Run setup | standard or realism | the run header states it; invalid ids are rejected |
| Inspect a zone | Land desk | field, zone | soil, moisture, coverage and yield estimate for that zone |
| Read grid status | Field card | field | resolution, shard count, coverage mask summary |
| Issue a zone work order | Work orders | field, zones, operation | exactly those zones covered, within mask and run caps |
| Open individual livestock | Animals desk | herd | a paged list of individuals with their key traits |
| Page the herd | Animals desk | page | the next page, with the cap and the reason for truncation |
| Compare a standard run | Runs | two runs | identical hash when realism is off, or the mismatch highlighted |
| Read a tick refusal | Integrity desk | - | the system-set divergence in plain words |

- **Control specificity:** the zone work order's zones are a multi-select over the field's zones with a "select all covered" toggle, the operation is a select, and the herd pager is a numbered control with a page-size select - never a comma-separated zone-id text box.
- **Bounds, units and defaults:** the zone selection is bounded by the coverage mask, the pager page size is 25 / 50 / 100 with 50 default, and every figure carries its unit chip (m resolution, ha area, % factor).
- **Picker over id:** zones are chosen by their map label and area ("Zone B - 6.2 ac - sandy loam"), and an animal by its visible tag in the herd page, not by a grid cell or animal id.

## Screens and panels

- **Run header:** ruleset, grid resolution, livestock detail, and a note that a standard run is comparable only to another standard run.
- **Zone view:** the field with zones drawn, each shaded by the chosen measure with a legend, and a zone inspector on selection.
- **Grid status chip:** resolution, how many cells are represented, whether it is a full grid or a run-length summary.
- **Zone order preview:** the covered zones highlighted, the uncovered remainder hatched, and the per-zone factor next to the total.
- **Individual herd page:** each animal as a row with id, key trait, and a link to its full record; a footer reads "showing 50 of N, capped".
- **Divergence card:** "The tick ran with a different set of systems than the canonical order. The run stopped instead of changing the physics." with the system names.
- **Comparison view:** two runs, their rulesets, and either a matching hash or the first differing field.

## Feedback and consequences

- **Before commitment:** the zone order preview states coverage and the per-zone effect, and the herd page states the cap before any request.
- **After commitment:** the grid delta and the whole-field effect are shown together so the player can check the composition.
- **Warnings:** a zone order that would exceed the mask cap is flagged with the largest expressible order.
- **Never hide:** a legacy fallback (coverage was approximated), a truncated herd page, or a realism-only number that has no standard equivalent - each is labeled, and a missing value is "not available under this ruleset", never a zero.
- **In-dialog receipt:** the zone order keeps its receipt - zones covered, per-zone factors, the whole-field total with a reconciliation check - until dismissed, so the agreement can be inspected rather than trusted from a toast.
- **Deal visible before commitment:** the order preview shows the covered and uncovered areas and the expected per-zone effect beside the total before the confirm, and the herd request states its page cap before any animal is fetched.

## Progression and unlocks

- **Day 1:** realism is an off-by-default choice with a one-line explanation; the standard experience is unchanged.
- **Early:** zone inspection and grid status, taught on one field.
- **Mid:** zone work orders and the reconciliation between zone and field effects.
- **Later:** individual livestock, with paging and SEIR-style health spread explained as the herd grows.
- **Across runs:** comparison views that refuse to mix rulesets and say why.

## Failure and recovery

- "This ruleset is not available: choose standard or realism_v1." -> the ruleset picker.
- "This zone order covers 12 of 40 zones; the rest of the field is unchanged." -> the preview is honest and the order can be widened or narrowed.
- "The coverage mask hit its run cap; the order was split into two runs." -> the two runs shown.
- "This herd page is capped at 50 individuals. Filter or export for the rest." -> the filter controls.
- "The tick refused: the system set did not match the canonical order." -> the run stops cleanly with the names and a report action.
- "This comparison mixes standard and realism runs and is not ranked." -> the reason and the same-ruleset alternative.

## Workers and automation

Zone work orders still bind to crew and machines, and the zone preview shows who will cover which zone. Individual animals can carry individual assignments (treatment, breeding) that appear on the people desk as specific tasks rather than a herd-wide blur.

## Accessibility and comfort

- Keyboard path through the zone map (zones as a list alternative), the herd pages and the comparison view.
- Status is icon + text + color; the zone legend uses labels and patterns as well as color.
- Units are always shown: metres for resolution, hectares for area, percent for factors.
- Reduced motion: the zone overlay fades in once; no sweeping grid animations.
- Large tables are paged and summarized rather than dumped.
- Keyboard path: the zone view has a list alternative where each zone is a row, Tab reaches the zone inspector and the order button in order, and the herd pager responds to Page Up/Down and arrow keys at its ends.
- At 360 px the zone map falls back to the list with no horizontal overflow, the individual herd rows collapse to tag plus one key trait, and touch targets are 44 px; axe reports no serious or critical violations on the zone order dialog.

## Player mental model and learnability

- **Prerequisites:** a field is not uniform, a herd is made of animals, and a ruleset changes the simulation.
- **Likely misconception:** that realism makes the game "more accurate so the numbers should match" - the correction: standard stays bit-identical, and realism numbers are comparable only within realism.
- **First success:** inspect one zone, issue a zone order, and see the zone effect compose to the field total.
- **Teaching order:** ruleset choice -> grid status -> zone inspection -> zone orders and reconciliation -> individual livestock -> snapshot comparison.
- **Safe practice:** a small field and a small herd in Practice mode; realism can be turned off without penalty.

## Usability risks

- **Realism numbers are compared with standard** - prevention: the run header and comparison refuse mixed rulesets; recovery: the reason is shown.
- **The grid is read as infinite detail** - prevention: the resolution and the shard count are always visible; recovery: the zone summary explains aggregation.
- **A herd page is read as the whole herd** - prevention: the cap and the total are in the footer; recovery: filters and export.
- **A legacy fallback is invisible** - prevention: approximated coverage is labeled; recovery: the exact zones are listed.
- **A zone outside the mask is disabled with no reason** - prevention: each unavailable zone is listed with "outside the coverage mask" or "over the run cap"; recovery: the largest expressible order button narrows the selection for you.
- **A paged herd is read as the whole herd** - prevention: the footer reads "showing 50 of 312 - capped", and the last page never shows a bare zero; recovery: filters and export are beside the pager.

## Emotional experience and pacing

- **Before:** curiosity, maybe a little awe at the detail.
- **During:** focus on the zone that matters, and the pleasure of the numbers agreeing.
- **After:** confidence that the detail is real and the standard run is untouched.
- **Peak and ending:** the peak is the zone effect reconciling to the field effect; the ending is a clean comparison view. Remove intimidation - the depth is opt-in and summarized.

## Juice and feedback moments

- **Zone overlay settles** (level 1): zones shade in once with the legend; reduced motion: instant; sound: none.
- **Zone effect reconciles** (level 2): the per-zone factors and the field total align with a check chip; reduced motion: final numbers; sound: none.
- **Individual herd opens** (level 2): the first page settles with each animal's trait; reduced motion: static rows; sound: a soft barn bed, opt-in.
- **Tick refusal** (level 3): the run stops with a calm amber card, not a crash; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- How much zone detail should the Guided Farm show before it becomes a GIS tool?
- Are individuals the right mental model for students, or should cohorts be the default?
- What is the right way to explain "same seed, different ruleset, not comparable"?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] An invalid ruleset is rejected with the valid choices named.
- [ ] A standard run with realism code present hashes identically to one without.
- [ ] Zone coverage is exact or explicitly labeled as a fallback.
- [ ] The per-zone effect and the whole-field effect are shown together and agree.
- [ ] A herd page always states its cap and total.
- [ ] A system-set divergence stops the run with the names, never changes physics silently.
- [ ] A comparison across rulesets is refused with a reason.
- [ ] No zone id, animal id, grid key or raw tool name appears on a player surface; zones are picked by label and area, animals by tag.
- [ ] Every number carries its unit (m, ha, %) and every list is bounded: the herd footer states cap and total, and the zone selection states how many of how many zones are chosen.
- [ ] The per-zone factors and the whole-field total are shown together before the confirm and again on the receipt with a reconciliation check.
- [ ] A missing value under realism reads "not available under this ruleset", and a standard run's figures are never shown beside realism's as if comparable.
- [ ] The zone order dialog and herd page are keyboard-complete, 360 px overflow-free, and axe-clean.

## Core dependencies (out of scope)

- Grid kernels, sharding, level-of-detail and coverage masks are engine spatial authority; the UI displays summaries and never recomputes the grid.
- Zone commit factors are engine math; the UI shows them.
- Livestock detail caps, SEIR spread and EPD expression are engine authority; the UI pages and displays.
- Canonical system order and the divergence guard are tick authority; the UI reports the refusal.
