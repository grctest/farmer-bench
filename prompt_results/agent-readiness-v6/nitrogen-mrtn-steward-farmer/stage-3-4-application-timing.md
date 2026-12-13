# Stages 3-4: application and timing

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime not re-probed. Evidence: source-verified.

## Stage 3 - Application

- `soil_test` (`field_work` domain, `fieldWorkToolEntries`) creates a delayed soil-test
  record; `createSoilTestRecord` / `soilTestResultAvailable` / `soilTestNitrateCredit` live
  in `src/farmbench/engine/soil-test.ts` with unique test ids and delayed availability.
- `order_input` prices fertilizer from the catalog (`inputsToolEntries`,
  `src/farmbench/engine/input-market.ts`); next-morning delivery means planting before
  delivery is a `NEEDS_INPUT_DELIVERY` rejection, not a silent no-op.
- `fertilise_field` / `apply_lime` build work orders through
  `src/farmbench/tools/registry-work-orders.ts`; nutrient basis conversion is
  `fertilizerNutrientApplication` (`src/farmbench/engine/fertilizer.ts`), product ids are
  checked by `isFertilizerProductId`, and soil writes go through `applyNutrients` /
  `applyLime` (`src/farmbench/engine/soil.ts`).
- Inventory reservation and machine/operator activation are the normal work-order path
  (`activateOperationWorkOrder` re-derives capacity from state,
  `src/farmbench/tools/registry-work-order-activation.ts`).
- Caller-supplied nutrient credit or pool overwrite: the credited rate is engine-derived
  (`authoritativeCreditedNRecommendation`) and the builder ignores caller credit fields;
  expired fertilizer is refused (`registry-work-orders.ts:1383-1397`).

## Stage 4 - Timing

- Fall anhydrous: `fallAnhydrousAllowed` (`src/farmbench/engine/nutrient-timing.ts:22`) is
  consumed by `fallNitrogenAssessment` (`nutrient-recommendations.ts:357`), which feeds
  `cornNitrogenRecommendation.fallAdjustedLbNPerAcre` (compensating wet-spring loss at
  `nutrient-recommendations.ts:671-678`).
- Wet-spring retention: `wetSpringRetention` (`nutrient-timing.ts:35`) is used by the
  recommendation path and by validity metamorphic checks (validity is not gameplay, but the
  recommendation path is live).
- Nitrate-credit decay: `nitrateCreditDecay` (`nutrient-timing.ts:129`) is called by the
  fertilizer builder at `src/farmbench/tools/registry-work-orders.ts:1457` on the latest
  completed soil test's measured nitrate, age and half-life. This contradicts the prompt's
  post-remediation note that it is not wired; source shows a live caller.
- Split-N efficacy: `splitNitrogenEfficacy` (`nutrient-timing.ts:244`) is consumed by
  `src/farmbench/engine/crop-operations.ts:511` and the planning helper
  `src/farmbench/tools/work-order-planning.ts:72`.
- Rejected orders do not mutate state or inventory: refusal branches return the input
  `state` before any materialization; timing blocks are evaluated while building the order.
- Queued orders revalidate timing on activation because activation re-derives resources and
  the operation guards run again (`activateOperationWorkOrder`).
