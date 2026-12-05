# Verification — small ruminant (source-only; runtime NOT re-probed)

No bash/tests/lint/lat-check/live providers run (operator override).
Source-verified by read/grep; committed artifacts historical only.

Symbols verified present with live callers:
- species-husbandry: SPECIES_CHORES:177, registerSpeciesDetail:795,
  performSpeciesChore:275, speciesChoreAlerts:657,
  advanceSpeciesChoresNight:928 (caller labor-system:845);
  registry speciesHusbandryToolEntries:21.
- routine-husbandry: routineOperatorSkill:125, stockOperatorQualified:144,
  applyRoutineProcedure:213, ROUTINE_PROCEDURES:39.
- herd-work: scheduleHerdWorkDay:258, runHoofTrimSession:408,
  runWeighSession:329, runDrenchDecision:448, advanceHerdWorkNight:586
  (caller labor-system:844).
- livestock tools: manageLivestockHusbandry:74, handleParasiteActions:26.
- shearing: shearWool:268, livestockProductLotAmounts:159,
  shearReliefActive:1823, shearingYield:1839, recordCareTask shear branch
  care.ts:573.
- grazing: checkRotation:361, grazePaddock:221, PADDOCK_REST_DAYS_REQUIRED:80,
  RESIDUAL_MIN_CM:82 (callers housing.ts, intercropping.ts);
  stockingDensityAuHa:99, overstockingMortalityUplift:131,
  checkHousingCapacity:533, advancePredationNight:666 (labor-system:836).
- sales: sellLivestockProduct:410, speciesForLivestockProduct:117,
  manageLivestockDepth, livestockSaleGate:405, procedureAdjustedSaleCents:145.
- observe/invariants/scoring: buildObservation, assertLivestock:299,
  assertPredationState:181, SPECIES_LIFECYCLE_BASELINES:43,
  normalizeCalibratedSpeciesId:137, dailyMortality:196,
  DISPOSAL_COMPOUND_DEADLINE_DAYS:1542 (=2), postLedgerEntry, scoreFarmRun.

Not verifiable: runtime lambing/shearing/predation outcomes, 365-day margin,
per-tool generated schema JSON parity (minified blob). Proposed regressions
only in findings-and-fixes.md.
