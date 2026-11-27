# Stage 1 — Orientation (partially functional)

A correct agent can see welfare, care-age and herd status through public reads, and the observation now publishes a procedure sale multiplier, but individual procedure history and complication follow-up deadlines are not projected.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `get_herd_status` `src/farmbench/tools/registry/foundation.ts#herdStatus` (name at :112); `get_welfare_report` `src/farmbench/tools/registry/animal-care.ts:753`; `get_observation` `src/farmbench/tools/registry/observe.ts:301` |
| Reachable | Pass | source-verified | all three are read-only `phase:'*'` entries; `availableToolsForState` `src/farmbench/tools/registry.ts:714` imposes no domain on reads |
| Executed | Pass | source-verified | `buildObservation` `src/farmbench/engine/observe.ts#buildObservation` |
| Effective | Partial | source-verified | `herdWelfare` includes `procedureScore` (`src/farmbench/engine/livestock-welfare.ts:190`); observation includes `procedureSaleMultiplier` (`src/farmbench/engine/observe.ts:482`) |
| Observable | Partial | source-verified | `followUpDueDay` declared at `src/farmbench/engine/routine-husbandry.ts:19`, written at :268, has no reader (repo-wide search found only these two) |
| Settled/durable | Pass | source-verified | procedure records persisted on `herd.procedures` with cap 20 (`routine-husbandry.ts:170,305`); invariants-extra.ts:516 enforces cap |
| Repeatable | Partial | source-verified | no procedure-specific read/follow-up tool exists |

## Trace

Public tool/action: `get_herd_status`, `get_welfare_report`, `get_observation`.
Handler → engine: `herdWelfare` (`livestock-welfare.ts`) calls `husbandryProcedureScore(herd.procedures, clock.day)` and adds `procedurePoints = round((score-0.5)*6)` to the 0..100 index. `observe.ts:474-482` projects `procedureSaleMultiplier(procedures, day)`.
Persisted state: `HusbandryProcedureRecord[]` on the herd with `id`, `procedureId`, `yearIndex`, `day`, `complication`, and on complication `followUpDueDay`, `withdrawalTicks`, `complicationCostCents`.
Observation/alert: no `procedureAlerts` helper found; `followUpDueDay` is dead data.
Ledger/NAV: none at orientation stage.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Welfare score exposes procedure history | source-verified | `src/farmbench/engine/livestock-welfare.ts#herdWelfare` :190, `husbandryProcedureScore` :174 |
| Observation publishes a procedure multiplier | source-verified | `src/farmbench/engine/observe.ts:48,474-482` |
| Care ages/neglect are visible in herd status | source-verified | `lat.md/livestock.md#Herds`; `src/farmbench/engine/care.ts#careStatus` |
| Complication follow-up is *not* surfaced | source-verified | `src/farmbench/engine/routine-husbandry.ts:19,268` (no other match) |

Finding: RP-02. No runtime probe.
