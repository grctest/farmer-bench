# Stage 4 — Growth and recovery (pasture-grazing farmer)

## Stage verdict

**Partially functional.** `restPaddockGrowth`, parasite decay and field regrowth are implemented, but paddock adapters drop the computed intake so rested/grazed forage never credits herd reserves; no public `rest_paddock` action exists (correctly).

## Scope

Distinguish field-pasture intake/regrowth from paddock `restPaddockGrowth`; verify `rotate_pasture` rests the vacated paddock, parasite load decays, degraded ceilings recover, and no invented public `rest_paddock` action.

## Evidence chain

| Gate | Current source | Label |
|---|---|---|
| Registry entry + phase | `rotate_pasture`/`graze_paddock` in `src/farmbench/tools/registry/housing.ts#housingToolEntries`; no `rest_paddock` tool (verified by name list) | source-verified |
| Provider schema / aliases | `paddockId`/`paddock_id`, `to_paddock`, `fromPaddockId` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified |
| Handler | `src/farmbench/tools/registry/housing.ts:366-...` and `:514-...` call `grazePaddock`/`restPaddockGrowth` adapters; results expose `intakeKg` only | source-verified |
| Engine mutation | `src/farmbench/engine/grazing.ts#grazePaddock` computes intake and consumes residual; `#restPaddockGrowth` restores forage ceiling; `#PARASITE_DECAY_PER_REST_DAY` decays load | source-verified |
| Scheduler / Night caller | Night grazing/rest pass via `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | source-verified |
| Persisted state / invariants | Paddock `restDays`, `residualCm`, `parasiteLoad`, `forageKgHa`, `forageCeilingKgHa`; `src/farmbench/engine/housing.ts#validatePaddockState` | source-verified |
| Observation | No paddock growth/rest readout in `observe-views.ts` | source-verified |
| Ledger / NAV / scoring | Intake not credited to feed reserves, so no downstream milk/condition/NAV effect from paddock grazing | source-verified |

## Positive path

Rotating away from a paddock sets `restDays` to 0 for the vacated paddock and invokes `restPaddockGrowth`; successive nights restore forage toward the degraded ceiling and decay parasite load by `PARASITE_DECAY_PER_REST_DAY`.

## Negative / guard path

The housing adapters return `intakeKg` in `data` but contain no `feedReserveKg`/`feedReserveValueCents` write, so the consumed forage is lost. Paddock tools are unreachable without seeded paddocks (PG-81-1).

## Citations

`src/farmbench/engine/grazing.ts#PADDOCK_REST_DAYS_REQUIRED`, `src/farmbench/engine/grazing.ts#RESIDUAL_MIN_CM`, `src/farmbench/engine/grazing.ts#restPaddockGrowth`, `src/farmbench/engine/grazing.ts#PARASITE_DECAY_PER_REST_DAY`, `src/farmbench/tools/registry/housing.ts#housingToolEntries`, `src/farmbench/engine/livestock-reserves.ts#NOMINAL_FEED_VALUE_CENTS_PER_KG`, `src/farmbench/engine/intercropping.ts#grazeCoverCrop`.

## Evidence labels

All claims source-verified. Runtime not re-probed.

## Stage findings

- PG-81-2 — High — paddock intake is dropped by the registry adapters; credit `feedReserveKg`/`feedReserveValueCents` at `NOMINAL_FEED_VALUE_CENTS_PER_KG` as `src/farmbench/engine/intercropping.ts#grazeCoverCrop` already does.
