# Stage 3 - Weather survival

`transplantWeatherFactor` and batch health should reach stand population and quality, so a weather-killed plug cannot become a full-value crop.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | pass | Weather factor is applied inside `useTransplantBatch` (`src/farmbench/engine/transplants.ts:390-395`). |
| Reachable | pass | Called on every successful hand-off. |
| Executed | pass | `effectiveHealthFactor = healthFactor * weatherFactor`; field path stores `transplantHealthPct` when != 1, zone path stores `effectData.transplantHealthFactor`. |
| Effective | partial | Field path: `crop-completion.ts:922-934` multiplies `planterPopulationFactor` by `transplantHealthFactor` read from `field.transplantHealthPct`. Zone path: `crop-zone-commit.ts:270-279` multiplies `populationFactor` by `effectData.transplantHealthFactor`. Both consume real persisted values. |
| Observable | pass | `healthPct` and `establishmentFactorPct` returned to the caller (`crop-animal-expansion.ts:1030-1031`); `transplantAlerts` flags health < 90 (`transplants.ts:488-511`). |
| Settled | pass | Health is persisted on the batch and advanced nightly (`transplants.ts:432-471`). |
| Repeatable | partial | See F102-02: weather can only haircut 10%. |

## Full trace

- Public tool / schema: implicit in `plant_transplants` (`crop-animal-expansion.ts:891-904`).
- Handler: `crop-animal-expansion.ts:905`.
- Engine mutation: `useTransplantBatch` (`transplants.ts:354`), `transplantHealthPopulationFactor` (`transplants.ts:214`), `transplantWeatherFactor` (`transplants.ts:342`).
- Scheduler / Night caller: `advanceTransplantNight` (`labor-system.ts:511`) updates `healthPct` from greenhouse disease pressure.
- Persisted state / invariants: `TransplantBatchState.healthPct` (`transplants.ts:82`); field `transplantHealthPct` (`field-state.ts:256`); invariant `transplantBonusPct` in 0..0.05 (`invariants-foundation.ts:97-98`).
- Observation / alert: health in greenhouse status (`greenhouse.ts:261`) and alerts (`transplants.ts:507`).
- Ledger / NAV: no direct ledger effect; affects realized yield/population at settlement.
- Source symbol: `src/farmbench/engine/transplants.ts#transplantWeatherFactor`, `#transplantHealthPopulationFactor`.
- Evidence class: source-verified.

## F102-01 status (re-audited, not re-reported as open)

The prior High claim was that `TransplantBatchState` has no health field and that weather only scales a <=2.5% bonus. That is no longer true in current source:

- `TransplantBatchState` has `healthPct` (`transplants.ts:82`) and it is written at raise time (`transplants.ts:311`) and updated nightly (`transplants.ts:455-461`).
- The health factor multiplies stand population at settlement in both the field path (`crop-completion.ts:933`) and zone path (`crop-zone-commit.ts:278`), not only the bonus.
- A batch at `healthPct = 0` yields `transplantHealthPopulationFactor = 0` (`transplants.ts:218-219`), so a disease-killed plug cannot establish a full-value crop.

Residual limitation is tracked as F102-02 (weather alone cannot kill: floor 0.9).
