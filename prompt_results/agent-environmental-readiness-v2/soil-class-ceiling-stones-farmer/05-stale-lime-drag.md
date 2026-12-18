# Stage 5 - Stale lime ceiling drag

## What works (source-verified)

- Lime pH correction is real: `applyLime` (`src/farmbench/engine/soil.ts`,
  733-750) raises pH with diminishing returns, and pH enters growth through
  `phQualityFactor` (`src/farmbench/engine/agronomy.ts`, line 2019;
  `nutrient-demand.ts`, 772). Zone lime writes `zoneSoils` via
  `src/farmbench/engine/spatial-nutrients-spray-health.ts#applyLimeToZones`
  (1121-1160); whole-field lime writes `field.soil` in
  `src/farmbench/engine/crop-operations.ts#applyLimeWorkOrder` (684-792).
- `get_soil_report` publishes the lime block with `limeStaleStatus`
  (`src/farmbench/tools/registry/observe.ts`, 1093-1128, including
  `stale`, `ceilingDragRetained`, `seasonsSinceApplication` and `reason`).
  `recommend_lime` (`src/farmbench/tools/registry/w3-read-tools.ts`, 264-347)
  and `fieldDecisionProjection` (`src/farmbench/engine/observe-alerts.ts`,
  3427-3450, 3506-3539) expose per-zone/field advice and the stale flag.
- `limeStaleStatus` (`src/farmbench/engine/soil-grading.ts`, 432-494) derives
  staleness from the persisted application date, clears on a later soil test,
  and `limeStalenessYieldFactor` (497-499) takes 3% off through
  `soilGradingQualityFactor` (523-548).

## Previous finding status

The prompt note says "former H-1 (stale-lime drag unreachable) ... resolved;
lime state reaches yield". The checked-in previous report had no stale-lime
H-1 - its H1 was the zoned class bypass - and against current code the stale
lime drag is **not** reachable on a zoned field: the only settlement caller
of `limeStalenessYieldFactor` is the whole-field harvest path
(`crop-completion-harvest.ts`, 932-949), which a zoned field cannot reach.
The claim is therefore historical/unverified; see finding C1.

## Gaps for an agent

- **Zoned lime is free and invisible (High; H2).**
  `applyZoneDECommit`'s lime branch (`src/farmbench/engine/crop-zone-commit.ts`,
  1369-1387) applies pH to zone soils and returns. It never consumes lime
  inventory, never posts the fertilizer/inventory ledger entry and never
  stamps `field.lime`. `applyLimeWorkOrder`
  (`src/farmbench/engine/crop-operations.ts`, 684-792) - the only code that
  does all three - is reached only through `applyCropWorkOrderCompletion`
  (`src/farmbench/engine/crop-completion.ts`, 1763-1765), which the scheduler
  skips for D/E orders on zoned fields
  (`src/farmbench/engine/scheduler/index.ts`, 2674-2706). The post-pass zone
  fan-out (2657-2669) applies the full rate to **every** zone regardless of
  the order's zone scope, so a one-zone lime order lifts the whole field.
  Consequences: lime stock never falls, no cost is booked, `get_soil_report`
  keeps reporting `lime.status: none`, and the staleness clock never starts.
- **Stale drag never reaches a zoned lot (Critical; C1).**
  `settleZonedHarvest` does not call `soilGradingQualityFactor`, so the 3%
  drag does not apply to the default harvest path.
- **Window contradicts the docs and inverts agronomy (Medium; M3).**
  `LIME_STALE_DAYS_WITHIN_HORIZON = round(365 * 0.75) = 274`
  (`soil-grading.ts`, 397-399), while `lat.md/crops.md` line 19 says
  `round(1.5 × 365)` = 548. Because the clock starts at application, lime
  applied on day 1 is "stale" by day 275 of the same season - a fresh
  application loses 3% before harvest. `LimeStaleness` carries no
  `windowDays`/`windowPolicy` label (415-424).
- **`paybackBeyondHorizon` has no production caller (Low; L7).** No caller
  passes `staleAfterDays`, so the three-season branch and its disclosure
  (442-457) are exercised only by tests.
- **Retest date differs by tool (Low; L4).** `get_soil_report` sorts completed
  tests by `sampledAt` (`observe.ts`, 1094-1104), while harvest
  (`crop-completion-harvest.ts`, 917) and `fieldDecisionProjection`
  (`observe-alerts.ts`, 3434) use `availableAt`. A pending test can clear the
  stale read in one tool but not the other.
- **The `apply_lime` advisory reads field pH only** (`observe-alerts.ts`,
  3506-3539; `registry-work-order-lime.ts`, 208-243), so after zone lime the
  card still says the field is acidic and repeats the same recommendation.

## Verdict

**pH response works, staleness does not.** Lime raises pH on both paths, but on
the default zoned farm it costs nothing, is not recorded, and its staleness
drag never settles.
