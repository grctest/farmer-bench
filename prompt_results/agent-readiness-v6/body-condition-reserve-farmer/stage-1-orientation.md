# Stage 1 — Orientation

Are condition, history, trend, reserve days, quality, freeze state and next
actions discoverable via `get_herd_status`, `get_observation` and
`track_condition mode=start|stop`?

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `get_herd_status` (`foundation.ts:136`), `track_condition` (`animal-care.ts:930`) |
| Reachable | Pass (source) | Read tools; `track_condition` is an animal-care action |
| Executed | Pass (source) | `herdStatus` (`foundation.ts:254`) |
| Effective | Partial | Condition/quality/freeze/colostrum/minerals shown; worst hunger/thirst tier omitted |
| Observable/recoverable | Pass (source) | `colostrum`, `minerals`, `withdrawal`, `herdRationStatus` fields |
| Settled/durable | n/a | Read stage |
| Repeatable/economical | n/a | — |

## Trace

- **Tool/schema.** `get_herd_status(detail=herd|cohort|individual, cursor, limit)`
  (`foundation.ts:249-1089`); `track_condition` action (`animal-care.ts:930`).
- **Handler.** `herdStatus` builds `base` fields including `conditionScore`,
  `feedQuality`, `waterQuality` (with `waterFreezeFraction`, `foundation.ts:409-412`),
  `colostrum`, `minerals` and `herdRationStatus` (`foundation.ts:396-438`).
- **Engine mutation.** None.
- **Scheduler/Night caller.** None.
- **Persisted state/invariants.** Reads `herd.conditionScoreHistory`,
  `herd.feedReserveKg`, `herd.waterReserveL`.
- **Observation/alert.** Reserve alerts (`livestock-reserves.ts:819`).
- **Ledger/NAV.** No settlement.
- **Source symbols.** `herdStatus` (`foundation.ts:254`),
  `colostrumStatus` (`livestock-nutrition.ts:351`), `reserveQualityReport`
  (`livestock-reserves.ts:297`).
- **Evidence class.** source-verified.

## Notes

`herdRationStatus` (`livestock-ration.ts:1534`) returns ration completeness and
cover days but **not** the per-head worst hunger/thirst tier or affected head
count, even though `rollupCohortNutritionFlags` computes them
(`livestock-reserves.ts:566-609`). See Stage 4 / BC-02. Stage verdict:
**source-supported, runtime not re-probed.**
