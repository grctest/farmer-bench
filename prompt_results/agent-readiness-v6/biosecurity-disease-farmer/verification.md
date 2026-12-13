# Verification - biosecurity and reportable-disease farmer

## What was done

- Read the design docs directly under `lat.md/` (non-test), plus `README.md` and `CHANGELOG.md`, in this workspace.
- Traced the containment loop in current source: tool registry entries, handlers, engine helpers, Night callers, observation and ledger/NAV paths.
- Re-derived each prior finding from source before keeping or dropping it. Prior reports were used only as id hints.

## What was not done (and why)

- No `bun test`, no full `check` chain, no `lat check` - the re-run rules forbid the full suite/check chain.
- No live model provider and no dispatcher probe. Runtime behavior is **not re-probed**.
- No source, test, catalog, config or `lat.md/` edits. Only this target folder was written.

## Fixed setup record

Seed `1`; ruleset `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`); canonical opening (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`); 365-day / 1,460-tick horizon (`src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`, `#TICKS_PER_CROP_YEAR`). This setup was recorded for any future authorized probe; none was run.

## Evidence classes used

- **source-verified** - read in the current source at the cited symbol; every finding and stage row.
- **committed-artifact** - none relied upon for a verdict.
- **runtime-probed** - none.
- **historical** - prior audit ids, used as hints only.

## Environment limitations

Mount probe: the workspace and the audit target were readable; no `EIO` was encountered while reading or writing this audit.

## Source map (primary symbols checked)

- Tools: `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`; `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock`, `#MANAGE_LIVESTOCK_ACTIONS`, `#liveHeadSaleGateBlock`; `src/farmbench/tools/livestock/registry-livestock-followups.ts#reportDiseaseFollowup`, `#depopulateFollowup`, `#standstillFollowup`; `src/farmbench/tools/registry/herd-health.ts#herdHealthToolEntries`; `src/farmbench/tools/registry/predation.ts#predationToolEntries`; `src/farmbench/tools/registry/animal-care.ts#animalCareEntries`.
- Engine: `src/farmbench/engine/livestock-disease.ts#HERD_PATHOGENS`, `#advanceHerdDisease`, `#vaccinateHerd`, `#herdQuarantined`, `#neighbourIntroductionMultiplier`; `src/farmbench/engine/livestock-reportable.ts#REPORTABLE_PATHOGENS`, `#REPORTABLE_STANDSTILL_DAYS`, `#DEPOPULATION_INDEMNITY_RATE`, `#orderStandstill`, `#depopulationPlan`, `#insideStandstillRadius`, `#insideControlZone`; `src/farmbench/engine/livestock-movements.ts#appendHerdMovement`, `#HERD_MOVEMENT_CAP`, `#issueMovementCertificate`, `#certificateForHerd`, `#movementEvasionFromHerd`; `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed`, `#withdrawalTicksRemaining`, `#recordTreatment`, `#deriveClinicalSick`; `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `#postEvasionFine`; `src/farmbench/engine/livestock-cohorts.ts#advanceAnimalsSeir`, `#saleGateForHerd`; `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` disease block; `src/farmbench/engine/livestock-detail-tick.ts#advanceHerdDetail`; `src/farmbench/engine/predation.ts#predationIntroductionMultiplier`, `#checkBarnHygiene`, `#installPredatorControl`, `#chooseDisposalMethod`; `src/farmbench/engine/labor-system.ts#runNightDomainPasses`.
- Observation/finance/state: `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection`, `#noticeEnablingTool`, `#namedDeadlines`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock`.

## Not covered

- Runtime dispatcher behavior, seed-level profitability and full 365-day completion: not probed.
- Species outside the livestock tool surface: out of scope for this persona.
