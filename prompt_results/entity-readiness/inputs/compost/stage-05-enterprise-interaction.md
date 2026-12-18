# Stage 5 — Interaction with the enterprise (`compost`)

Result: **fully functional**. Evidence class: **source-verified**; runtime behavior **not re-probed**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | pass | Effects read through standard tools (`get_amendment_status`, `get_field_status`). |
| Reachable | pass | Amendment effects run in the standard system set for every field carrying records. |
| Executed | pass | Agronomy and crop-nutrient helpers consume persisted records each tick. |
| Effective | pass | Uptake/water reach yield/quality; N reaches soil pool and crop uptake; NAV soil bucket prices persisted N. |
| Observable | pass | Field observation and status publish the derived factors. |
| Settled/durable | pass | Dependent reads consume persisted `field.amendments`, not caller claims. |
| Repeatable/economical | pass (mechanism) | Per-cycle effects recompute from live records; economics not evidenced. |

## Complete trace

- **Public tool/action + schema:** `get_amendment_status` (field_work, order 24.96, phase `*`, readOnly)
  returns `records`, `uptakeFactor`, `waterFactor`, `nitrogenCreditKgHa` from state.
- **Registration / availability:** `tools/registry/soil-amendments.ts#soilAmendmentToolEntries[1]`;
  phase `*` so observable in every window.
- **Handler:** finds field by id, returns verbatim records and derived factors; unmodelled paging/zone
  args echoed in `ignoredArgs`.
- **Engine mutation / propagation:** none at read time. The enterprise effect is written at application
  (stage 3) and consumed by:
  - `engine/agronomy.ts#1844` `amendmentUptakeFactor` → `physicalQualityRaw` → crop quality → harvest value.
  - `engine/agronomy.ts#2015` `amendmentWaterFactor` → `waterQuality` → stress-limited yield.
  - `engine/agronomy.ts#1419/#1423` `amendmentNitrogenCreditPerTick` → `applyNutrientFlux` →
    persisted soil N → `applyCropNutrientUptake` → `nutrientQuality` → yield/quality.
  - `engine/scoring.ts#environmentalQualityBreakdown` prices persisted soil N/P/K (signed, neutral when
    absent), so the N contribution reaches NAV once, from state.
  - `engine/observe-views.ts#3697–3700` and `#soilAmendmentAlerts` publish the same derived numbers.
- **Scheduler/Night caller:** `engine/systems.ts#createAgronomySystem` runs the per-tick field pass;
  no separate Night settlement owns the amendment effect (the ledger posting is synchronous at apply).
- **Persisted state / invariants:** all consumers read `field.amendments` + `state.clock` — a caller's
  claimed rate/window is never used; invariants validate the records (stage 3).
- **Observation/alert:** field status and amendment status disclose the factors; no second price/effect
  authority found.
- **Ledger/NAV settlement:** fertilizer/cash posting once; effect reaches yield/lot value and soil NAV
  through persisted truth. Sale outlets are not amendment-specific (compost is an input, not a sold lot).
- **Exact symbols:** `engine/agronomy.ts#createAgronomySystem` (uptake 1844, water 2015, N 1419/1423),
  `engine/crop-nutrients.ts#amendmentNitrogenCreditPerTick`, `engine/scoring.ts#environmentalQualityBreakdown`,
  `engine/observe-views.ts#soilAmendmentAlerts`.

## Scope notes

- Seed/variety and population functions the prompt named
  (`engine/varieties.ts#varietiesForCrop/#rankVarieties`,
  `catalog/seed-populations.ts#seedRateSeedsPerAcre/#seedPopulationForCrop`) are present, distinct and
  reach planting population, but they are **not on the compost application path**; compost affects crop
  quality/soil N after stand establishment. No coupling defect found.
- A second compost route exists: `engine/manure-storage.ts#applyFinishedCompost` (cured windrow,
  `tools/registry/manure-storage.ts` action `apply`) calls `applySoilAmendment` and additionally applies
  setback/winter gates with an efficacy factor. It still charges the catalog per-acre application cost;
  this is reported for completeness, not scored as a mint (no cash creation; the charge is balanced).
