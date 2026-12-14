# Realism_v1 deep-detail farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/06-realism-v1-deep-detail-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine already publishes zone truth per field, a paginated grid-status tool and a single realism ruleset, and the run-detail page shows the ruleset id and a grid record count, but the player dashboard has no ruleset choice, no zone view, no grid chip, no zone-order preview and no individual herd page, so the depth is reachable only through the Manual tool browser.

## What the prompt asks for

- The ruleset is chosen clearly; an unknown ruleset is rejected with the valid choices, and a standard run is identical with or without the realism code present.
- Zone detail and grid status answer what a zone's soil, coverage and yield look like, with the resolution stated.
- A zone-based work order covers exactly its zones, respects the mask and run caps, and falls back to legacy field coverage when it cannot be expressed - the fallback labelled.
- Per-zone effects compose to the whole-field effect the player would have seen without realism, agreeing to the cent.
- An individual-detail herd shows individuals when asked, never dumps an unbounded table, and explains the cap when a page is truncated.
- Grid and detail ticks run in the canonical order, and a system-set divergence is refused rather than silently changing the physics.
- Grid snapshots and deltas replay exactly, and NAV or score comparisons are made within the ruleset only.

## Current UX support

Legend: yes = the mode has the surface and the evidence behind it; partial = the mode has some of it; no = nothing player-facing exists.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Ruleset chosen, invalid rejected with choices | no | no | no | `ModeChooser.tsx` has no ruleset; the engine accepts only `realism_v1` (`advanced-systems-state.ts:17-18`) and validates it (`invariants-advanced-systems.ts:412-414`) |
| Run header states ruleset, resolution, livestock detail | partial | partial | partial | `RunDetail.tsx:261` shows a ruleset row; the game HUD hard-codes "Standard · scored" (`farm-summary.tsx:39`); no resolution or detail label |
| Zone detail observable | no | partial | no | Zones are published per field (`observe.ts:1005-1015`, `:3718-3740`); only `get_zone_detail` in the tool browser (`observability.ts:1226`) |
| Grid status chip | partial | partial | no | Grid record count in `RunDetail.tsx:160-166`; `get_grid_status` is paginated and never dumps the raster (`registry/grid.ts:136-150`) |
| Zone-scoped work order with coverage preview | no | partial | no | `zoneId`/`zones[]` arguments on field work (`field-work.ts:240-283`); the Guided dialog has no zone picker or per-zone preview |
| Zone effect reconciles to the field effect | no | no | no | No UI composes zone and field numbers |
| Individual livestock, paged with a cap | no | partial | no | Herd page is aggregate sections (`animals-desk.tsx:552-745`); the milk-test tool pages cows at 25 (`observability.ts:1594-1640`) |
| System-set divergence refused and reported | no | no | no | Canonical order is engine authority; no divergence card in the frontend |
| Snapshot replay and same-ruleset comparison | partial | partial | partial | Replay frame hash (`RunDetail.tsx:339`), verify (`:197`), `CompareScreen`; no ruleset refusal in the compare UI |

## Gaps

- There is no ruleset surface in the game. The only mention is a row on the benchmark run detail (`RunDetail.tsx:261`); the HUD's "Standard · scored" (`farm-summary.tsx:39`) is a fixed label that does not reflect the run's ruleset, spatial resolution or livestock detail.
- Zone truth is invisible in the player dashboard. `FarmFieldObservation.zones` (`observe.ts:1005-1015`) is mapped at `:3718-3740`, but `field-desk.tsx` treats "zone" only as a searchable record kind (`:305`, `:350`) and the Farm board draws fields as flat treemap tiles (`farm-board.tsx:118-235`).
- Grid status is a benchmark readout, not a field chip: one summary row in `RunDetail.tsx:160-166` versus a tool that pages cells at 25 with dirty-zone highlights (`registry/grid.ts:136-150`).
- Zone work orders are a schema capability, not a game verb: the zone arguments exist on `plant_field`, `spray_field`, `start_work_order` and others (`field-work.ts:240-283`), but `action-dialog.tsx` renders only generic inputs (`:84-92`, `:447-550`), so a student cannot pick zones or see coverage.
- No reconciliation exists between zone and field effects anywhere in the frontend.
- The herd is deep but not individual: `HerdPage` (`animals-desk.tsx:552-745`) offers sections for condition, reproduction, lifecycle and history, but no per-animal page, cap or truncation reason.
- Tick-order divergence has no UI; the run simply stops in the engine if the system set differs.
- Comparison does not refuse mixed rulesets in the UI; `CompareScreen` has no ruleset field to check, even though the runs route carries `rulesetId` (`routes/runs.ts:90-91`).

## Proposed UX

- **Run setup card:** "Simulation detail" with the ruleset picker (the valid ids only), the grid resolution ("1 m grid, 4 zones on this field"), and the livestock detail. A one-line note: "A standard run is comparable only to another standard run." Invalid ids are refused inline with the valid choices.
- **Field card, grid chip:** resolution, cells represented, and "full grid / run-length summary" in one chip; clicking it opens the grid sheet with the paged summary, never the raster.
- **Zone view (Land or Fields desk):** the field map with zones drawn, each shaded by the chosen measure (soil, moisture, coverage, yield) with a labelled legend and a pattern fallback; selecting a zone opens a side inspector with the zone's numbers and a "issue work here" button. A list view of zones is always available beside the map.
- **Zone-order preview:** covered zones highlighted, the remainder hatched, the per-zone factor beside the field total, and the run-cap split ("the order was split into two runs") shown before confirming.
- **Reconcile strip after commit:** the per-zone effects and the whole-field effect side by side with a check chip when they agree, and the differing zone named when they do not.
- **Individual herd page:** each animal as a row with id, key trait and a link to its record; a footer that always reads "showing 50 of N - capped", with filters and export.
- **Divergence card:** "The tick ran with a different set of systems than the canonical order. The run stopped instead of changing the physics." with the system names and a report action.
- **Comparison view:** two runs with their rulesets; either a matching hash or the first differing field, and a refusal with the reason when the rulesets differ.
- **Primary flow:** choose the ruleset -> read the grid chip -> inspect a zone -> issue a zone order from the preview -> reconcile -> open one animal -> compare only within the ruleset.

## Data and server needs

- Add `rulesetId`, spatial resolution, grid enabled and livestock detail to the session view (`protocol.ts` SessionView around `:589`), not just the run manifest.
- Project the per-field `zones` already observed (`observe.ts:3718-3740`) into the typed `TurnContext.fields` used by the frontend, with the resolution and zone count.
- Expose grid status as a bounded desk view (records, fields, resolution, layers, dirty zones) rather than a tool-only result (`registry/grid.ts:136-150`).
- Surface the zone order preview and the post-commit zone/field composition from the engine's zone commit result; the UI must not multiply factors itself.
- Return herd pages with `total`, `shown`, `cap` and the truncation reason from the individual-detail projection (`livestock-tick.ts:1874-1885`).
- Provide comparison eligibility (seed, ruleset, version) to the compare route (`routes/runs.ts:90-91`).
- Keep `redactSeeds` (`observation.ts:77`) applied; a ruleset comparison never reveals the seed.

## Accessibility

- Keyboard path through the zone map (zones as a list alternative), herd pages and the comparison view.
- Status is icon + text + colour; the zone legend uses labels and patterns as well as colour.
- Units are always shown: metres for resolution, hectares for area, percent for factors.
- Reduced motion: the zone overlay fades in once; no sweeping grid animation.
- Large tables are paged and summarized rather than dumped, with the cap and total in the footer.

## Player mental model and learnability

- **Prerequisites:** a field is not uniform, a herd is made of animals, and a ruleset changes the simulation.
- **Likely misconception:** realism makes the game "more accurate", so the numbers should match the standard run. The correction: standard stays bit-identical, and realism numbers are comparable only within realism.
- **First success:** inspect one zone, issue a zone order, and see the zone effect compose to the field total.
- **Teaching order:** ruleset choice -> grid status -> zone inspection -> zone orders and reconciliation -> individual livestock -> snapshot comparison.
- **Safe practice:** a small field and a small herd in Practice mode; realism can be turned off without penalty.

## Usability risks

- **Realism numbers are compared with standard** - prevention: the run header and comparison refuse mixed rulesets; recovery: the reason is shown.
- **The grid is read as infinite detail** - prevention: resolution and shard count always visible; recovery: the zone summary explains aggregation.
- **A herd page is read as the whole herd** - prevention: the cap and total in the footer; recovery: filters and export.
- **A legacy fallback is invisible** - prevention: approximated coverage is labelled; recovery: the exact zones are listed.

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
- What is the right way to explain "same seed, different ruleset, not comparable"?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] An invalid ruleset is rejected with the valid choices named.
- [ ] A standard run with realism code present hashes identically to one without.
- [ ] Zone coverage is exact or explicitly labelled as a fallback.
- [ ] The per-zone effect and the whole-field effect are shown together and agree.
- [ ] A herd page always states its cap and total.
- [ ] A system-set divergence stops the run with the names, never changes physics silently.
- [ ] A comparison across rulesets is refused with a reason.

## Core dependencies (out of scope)

- Grid kernels, sharding, level-of-detail and coverage masks are engine spatial authority; the UI displays summaries and never recomputes the grid.
- Zone commit factors are engine math; the UI shows them.
- Livestock detail caps, SEIR spread and EPD expression are engine authority; the UI pages and displays.
- Canonical system order and the divergence guard are tick authority; the UI reports the refusal.
- Whether standard and realism remain two selectable rulesets or one ruleset with fidelity switches is a product/engine decision; the UI must follow whatever the engine declares.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - There is no ruleset surface in the game. The only mention is a row on the benchmark run detail (`RunDetail.tsx:261`); the HUD's "Standard · scored" (`farm-summary.tsx:39`) is a fixed label that does not reflect the run's ruleset, spatial resolution or livestock detail.
  - Zone truth is invisible in the player dashboard. `FarmFieldObservation.zones` (`observe.ts:1005-1015`) is mapped at `:3718-3740`, but `field-desk.tsx` treats "zone" only as a searchable record kind (`:305`, `:350`) and the Farm board draws fields as flat treemap tiles (`farm-board.tsx:118-235`).
  - Grid status is a benchmark readout, not a field chip: one summary row in `RunDetail.tsx:160-166` versus a tool that pages cells at 25 with dirty-zone highlights (`registry/grid.ts:136-150`).
  - Zone work orders are a schema capability, not a game verb: the zone arguments exist on `plant_field`, `spray_field`, `start_work_order` and others (`field-work.ts:240-283`), but `action-dialog.tsx` renders only generic inputs (`:84-92`, `:447-550`), so a student cannot pick zones or see coverage.
  - No reconciliation exists between zone and field effects anywhere in the frontend.
  - The herd is deep but not individual: `HerdPage` (`animals-desk.tsx:552-745`) offers sections for condition, reproduction, lifecycle and history, but no per-animal page, cap or truncation reason.
  - Tick-order divergence has no UI; the run simply stops in the engine if the system set differs.
  - Comparison does not refuse mixed rulesets in the UI; `CompareScreen` has no ruleset field to check, even though the runs route carries `rulesetId` (`routes/runs.ts:90-91`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
