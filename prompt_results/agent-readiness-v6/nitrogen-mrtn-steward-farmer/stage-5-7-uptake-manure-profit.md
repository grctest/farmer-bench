# Stages 5-7: uptake and export, manure overlap, profit

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime not re-probed. Evidence: source-verified.

## Stage 5 - Uptake and export

- Beta-shaped demand: `cropUptakeShapes` (`src/farmbench/engine/nutrient-demand.ts:407`),
  `cumulativeBetaUptake` (`:617`) and `betaUptakePeak` (`:683`) are consumed by
  `applyCropNutrientUptake` (`src/farmbench/engine/crop-nutrients.ts:201`) and the spatial
  nutrient pass (`spatial-nutrients-spray-health.ts:323`).
- Harvest export settles through `settleCropNutrientsAtHarvest`
  (`crop-nutrients.ts`) called from crop completion, and `harvest_field` is registered in
  `fieldWorkToolEntries`.
- Export is capped by the available pools because uptake draws from persisted soil pools;
  `nutrientMassBalance` (`soil.ts`) is the reconciling read.
- The same persisted nutrient truth reaches observations and sale quality through the crop
  stand's nutrient state and quality grading, not a caller label.

## Stage 6 - Manure overlap

- Reachable only when the opening records manure/livestock; otherwise this stage is a
  reachability limit, and no livestock enterprise is added by this persona.
- `apply_manure` is registered in `manureToolEntries`
  (`src/farmbench/tools/registry/manure.ts`); `calculateManureNutrients`,
  `manureIncorporationTiming` and `manureVolatilizationLossFraction` live in
  `src/farmbench/engine/manure-application.ts`.
- Double counting is prevented by the MRTN path: recorded year-one manure N enters both the
  builder and the readout as `manureLbNPerAcre` through
  `recordedManureNitrogenCreditLbNPerAcre` (`nutrient-recommendations.ts:485`), and it is a
  soil-pool credit (`creditKinds` includes `soil_pool`), distinct from the one-time residue
  credit (`nutrient-recommendations.ts:636-642`).

## Stage 7 - Profit

- Over-application is visible: small-grain rates above the catalog band are echoed in
  `smallGrainIgnoredArgs` (`registry-work-orders.ts:1503-1529`), corn underfeeding is a
  `corn_underfed` warning (`:1494-1498`), spreader uniformity is priced from the metered
  rate (`spreaderUniformityOutcome`, `:1405-1414`), and wet-spring/fall timing adjusts the
  recommended rate.
- Right-rate/right-time reward vs over-application punishment cannot be established from
  source alone; a second application/harvest cycle and terminal nutrient mass balance,
  ledger, NAV and invariants require a runtime season, which this re-run does not perform.
- Technical support: `get_nitrogen_balance`, `nutrientMassBalance`, `computeNav` and
  `assertStateInvariants` exist to observe and validate terminal state.
