# Verification

## Fixed evidence setup

- Seed: `1` (persona example). Current ruleset. Opening scenario: "standard diversified
  farm". Horizon: 365 days.
- No dispatcher probe, harness run, `bun test`, full check chain or live model provider was
  used. Runtime behaviour is **not re-probed**; every claim is **source-verified** from the
  current tree.
- No mount errors were encountered while reading this project.

## What was verified

- Phase clock and windows: `src/farmbench/engine/clock.ts:20-60`.
- Dispatcher day advance and horizon: `src/farmbench/runner/dispatcher.ts:1290-1450`;
  `src/farmbench/runner/phase-controller.ts:26-110`.
- Owner wellbeing and status: `src/farmbench/engine/wellbeing-system.ts:12`, `:389-450`;
  `src/farmbench/engine/labor-system.ts:130-175`, `:390-430`, `:641`, `:1193`.
- Owner hours and capacity: `src/farmbench/engine/scheduler/capacity.ts:362-440`,
  `:500-585`, `:700-735`; `src/farmbench/engine/labor.ts:488-494`;
  `src/farmbench/engine/scheduler/index.ts:1890-1935`.
- Resume/cancel: `src/farmbench/engine/scheduler/carry-over.ts:640-830`;
  `src/farmbench/engine/scheduler/index.ts:2140-2460`.
- Work-order activation: `src/farmbench/tools/registry-work-orders.ts:2485-2635`.
- Crew hint: `src/farmbench/engine/labour-management.ts:159-170`.
- Observation/owner payload: `src/farmbench/engine/observe.ts:3779`, `:4042-4050`;
  `src/farmbench/tools/registry/observe.ts:1510`, `:1703`.

## What could not be verified

- The actual seed-1 solo run: hours worked, fatigue, cash, NAV. No runtime probe was authorized.
- Machine acquisition lead times and owner installation hours.
- The exact slip-risk consequence of fatigue.
- Round truncation in a real plan.
- The scripted farm-year economics.

## Queries used

- `grep` over `src/farmbench` for `PHASE_WINDOWS`, `parseSleepRequest`,
  `MAX_END_DAY_TRANSITIONS`, `invokeToolCore`, `clockToolEntries`, `laborToolEntries`,
  `advanceOwnerWellbeing`, `ownerStatusPayload`, `OWNER_OPERATOR_BANDS`,
  `capacityResourcesForState`, `ownerHoursForState`, `schedulableCrewSlots`,
  `autoResumeDecision`, `applyResumeCancel`, `runScheduler`, `availableToolsForState`,
  `fieldWorkToolEntries`, `buildObservation`, `visibleProfitOpportunities`,
  `postLedgerEntry`, `assertStateInvariants`, `scoreFarmRun`, `runScriptedFarmYears`,
  `sunkCostPerAcre`, `crewHint`.
- Direct reads of the cited files and of the listed `lat.md` sections.
- `lat search` / `lat locate` returned no sections in this workspace during the run, so
  direct reads and `grep` were used instead.

## Evidence-class summary

| Class | Count |
| --- | --- |
| source-verified | all 4 findings |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

## Prior-audit notes checked

- `capacityResourcesForState` and `autoResumeDecision` exist (`capacity.ts:362`,
  `carry-over.ts:665`).
- `ownerStatusPayload` publishes workload fields (SOLO-02 resolved half).
- `crewHint` is honest advice: it states a solo run is viable and hiring is optional
  (`labour-management.ts:159-170`).
- SOLO-01 (no fixed-seed no-hire margin) remains open.
