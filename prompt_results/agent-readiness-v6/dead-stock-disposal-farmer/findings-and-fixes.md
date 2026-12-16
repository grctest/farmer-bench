# Findings and fixes

## DS-04 — Medium — Two Night waste authorities and no inspection preview
- **Owner:** `src/farmbench/engine/waste-system.ts#advanceWasteNightTick` (line 458, called from `finance/lending-night.ts:168`) vs `src/farmbench/engine/automation.ts#advanceWasteInspectionNight` (line 450, called from `runNightAutomations`), which consumes `#wasteInspectionOutcome` (line 1037).
- **Evidence (source-verified):** both paths run on the same Night and derive missed collection/spill facts independently: the lending path emits collection-missed notices and per-spill penalty postings with once keys; the automation path samples duties and posts `wasteInspectionOutcome` liability plus a `WASTE_INSPECTION` notice. Neither `sampleWasteDutiesForInspection` nor `wasteInspectionOutcome` is called from any read-only surface.
- **Impact:** an agent can be charged twice for one underlying miss and cannot preview the inspection exposure before the Night closes.
- **Fix:** have the inspection pass consume the persisted missed-duty facts written by `advanceWasteNightTick` (single source), and add a read-only `get_waste_status` section that calls `sampleWasteDutiesForInspection`/`wasteInspectionOutcome` for a preview without posting. Keep the notice ids year/day keyed.
- **Positive regression:** one missed collection with no spill → exactly one notice and one liability posting across a full Night; the preview reports the same sampled duties and liability.
- **Negative regression:** a contained spill within 24 h → no penalty, no inspection liability, preview zero.

## DS-02b — Low — Disposal enabling tool names a tool without a dispose action
- **Owner:** the `disposal` slice in `src/farmbench/engine/observe.ts#buildObservation`.
- **Evidence (source-verified):** the slice publishes `enablingTool: manage_livestock`, but the real entries are `husbandry_task task=dispose` (`animal-care.ts`) and `manage_predation action=dispose` (`predation.ts:98`); `manage_livestock` has no dispose action in its table.
- **Fix:** point `enablingTool` at `husbandry_task` (or the predation entry when a predation seam is registered), and add a `task: 'dispose'` hint.
- **Positive regression:** dead-stock alert names a tool whose action clears the clock.
- **Negative regression:** a herd without dead stock produces no slice.

## Resolved / not reproduced (re-verified in current source)
- DS-01: both disposal handlers write the shared dispose duty (`recordDisposalCareTask`/`pairedDisposalClear`).
- DS-02: the disposal slice exists with `deadlineHours`, `daysSinceDeath`, `enablingTool`.
- DS-03: `advanceDisposalCompounding` reads no ruleset; the doc comment claiming realism gating is stale. The live gate is `enableDisposalCompounding`.
