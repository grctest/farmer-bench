# Verification - herd-work-day farmer

## What was done

- Read the non-test `lat.md/` design docs plus `README.md` and `CHANGELOG.md`.
- Traced the muster loop in current source from the tool registry through the handler, engine helper, Night pass, observation, ledger and invariants.
- Re-derived every prior finding; HWD-05 was dropped as resolved, the rest were kept with current evidence.

## What was not done (and why)

- No `bun test`, no full `check` chain, no `lat check` (re-run rules).
- No live model provider and no dispatcher probe. Runtime behavior is **not re-probed**.
- No source, test, catalog, config or `lat.md/` edits; only this target folder was written.

## Fixed setup record

Seed `1`; ruleset `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`); canonical opening (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`); 365-day / 1,460-tick horizon (`src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`, `#TICKS_PER_CROP_YEAR`). Recorded for a future authorized probe; none was run.

## Evidence classes

- **source-verified** - every stage row and finding here.
- **committed-artifact**, **runtime-probed** - none.
- **historical** - prior audit ids used only as hints.

## Environment limitations

No mount `EIO` was encountered on the paths read or written.

## Source map

- `src/farmbench/tools/registry/herd-work.ts#herdWorkToolEntries`
- `src/farmbench/engine/herd-work.ts#HERD_WORK_KINDS`, `#MAX_HERD_SESSIONS`, `#scheduleHerdWorkDay`, `#runWeighSession`, `#runHoofTrimSession`, `#runDrenchDecision`, `#advanceHerdWorkNight`, `#herdWorkAlerts`, `#recordDirectHerdChore`, `#herdWorkCompletionGate`, `#pruneCompletedHerdSessions`
- `src/farmbench/engine/vaccine-efficacy.ts#vaccineEfficacy`
- `src/farmbench/engine/livestock-husbandry.ts#drenchEfficacy`, `#TREATMENT_PRODUCT_RULES`
- `src/farmbench/engine/livestock-health.ts#recordTreatment`, `#withdrawalTicksRemaining`
- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`
- `src/farmbench/engine/livestock-breeding.ts#DEFAULT_CULL_WEIGHT_KG`, `#defaultCullPriceCentsPerHead`
- `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (weight/growth block), `src/farmbench/engine/livestock-tick-helpers.ts#bodyConditionScore` caller
- `src/farmbench/engine/labor-system.ts#runNightDomainPasses`
- `src/farmbench/engine/state/invariants-extra.ts#assertHerdWorkState`
- `src/farmbench/tools/registry/animal-care.ts#animalCareEntries` (vaccinate, welfare, track_condition), `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic`

## Not covered

Runtime dispatcher behavior, seed-level profitability and full-year completion were not probed.
