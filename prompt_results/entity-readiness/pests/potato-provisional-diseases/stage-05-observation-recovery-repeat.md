# Stage 9-11: observation, failure modes, profit and repeatability

## Stage 9 - Observation and alerts

**Verdict: partial.**

| Surface | PVY/blackleg visible? | Evidence |
|---|---|---|
| `scout_field` free walk | partial | It persists a bounded `scoutingHistory` entry (`field-work.ts:898-936`) built from `pestProfileForCrop` with `includeProvisional: true`, so at a stage where late blight is excluded these profiles can be named. The recorded `pressure` is the max of all guilds, not the selected profile's guild (`:903-910`). **source-verified** |
| `pestObservationAlerts` threshold alert | no | Uses `profileForCropState` without `includeProvisional` (`pests.ts:667-677`), so it can never raise a PVY/blackleg alert. **source-verified** |
| Next-day forecast alert | yes | `observe-alerts.ts:1916-1943` iterates **all** `PEST_PROFILES` including provisional, stage-gated, and calls `pestDegreeDayPressure`. **source-verified** |
| `buildObservation` incident view | generic | `pestIncidentAdvisory` (`pests.ts:217-247`) rebuilds from scouting history without naming a profile. **source-verified** |

A hidden outbreak is therefore partly mitigated: the forecast alert can surface
these profiles, but the economic-threshold alert and the spray gate cannot.

## Stage 10 - Failure modes and recovery

**Verdict: specific, non-destructive codes verified in source; not runtime-probed.**

| Failure | Code / path | Evidence |
|---|---|---|
| Duplicate treatment | `DUPLICATE_SPRAY` (`field-work.ts:422-442`) | **source-verified** |
| Below threshold | `BELOW_ACTION_THRESHOLD` (`field-work-resistance.ts:196-218`) | **source-verified** |
| No fresh scout | `ENABLING_TOOL_REQUIRED` + `SCOUT_REQUIRED` (`field-work-resistance.ts:165-194`) | **source-verified** |
| Extreme resistance | `RESISTANCE_LIMIT` (`field-work-resistance.ts:256-268`) | **source-verified** |
| Label/PHI/REI/buffer | `LABEL_VIOLATION` with per-block data (`registry-work-orders.ts:2036-2084`) | **source-verified** |
| Insufficient inventory | `QUEUED` with `INSUFFICIENT_INVENTORY` (`registry-work-orders.ts:1998-2012`) | **source-verified** |
| Insufficient cash | No cash check inside `spray_field`; product purchase is a separate path. Not a defect by itself, but the prompt's "insufficient cash for treatment" rejection is not produced by this tool. | **source-verified** |
| Caller-forged efficacy | Not reachable through the dispatcher; the override is an internal API parameter only. | **source-verified** |

Each rejection returns the unchanged `state`, so no lot or cash is minted.

## Stage 11 - Profit, invariants and repeatability

**Verdict: not verifiable (runtime), and no economic case exists for these profiles.**

- `assertStateInvariants` is the state guard (`src/farmbench/engine/state/invariants.ts`); no source path specific to PVY/blackleg can corrupt it because these profiles never write persisted pest state.
- A second potato season would carry only generic chemistry resistance; no PVY/blackleg pressure or resistance state is persisted, because `settledPestProfileId` and stand telemetry never name them.
- Economic reconciliation is impossible: treatment cost is never charged and no yield/grade is saved or lost for these profiles. No seed can establish entity profitability.
- Runtime behavior (365-day terminal state, invariant survival) was **not re-probed**.
