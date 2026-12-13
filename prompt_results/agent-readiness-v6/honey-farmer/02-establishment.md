# Stage 2 - Establishment (establish, place, plan_move)

Can an apiary-only agent acquire colonies, site them, and brief a hive move without
hidden state or caller-forged values?

**Stage verdict: fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Evidence | Class | Status |
|---|---|---|---|
| Exposed | `manage_bees` action `establish`/`place`/`plan_move` reachable through the single `apiary.ts:46` entry; `plan_move` handled by `src/farmbench/tools/livestock/registry-apiary-upkeep.ts#planHiveMove` | source-verified | pass |
| Reachable - capacity | `establish` rejects at `max_colonies` with `CAPACITY_EXCEEDED` and publishes `maxColonies` (`registry-livestock-bees.ts#manageBeesCore`) | source-verified | pass |
| Reachable - cash | `INSUFFICIENT_FUNDS` publishes `enablingTool: 'borrow_operating_line'` and `requiredCents` | source-verified | pass |
| Reachable - identity | `allocateColonyId` reads live `B-<n>` ids and `apiaryColonyHighWater`; `establish` persists the new high-water mark (`src/farmbench/engine/apiary-gates.ts#allocateColonyId`, `#withColonyHighWater`) | source-verified | pass |
| Executed - ledger | `establish` posts `apiary` debit / `cash` credit at `hive_value_cents` and recomputes cash from the ledger | source-verified | pass |
| Executed - siting | `place`/`reposition` parse `fieldId`, `siteKind`, `standPlanId`, `standId`, `waterCheckPassed` (`parseHiveBriefing`) and upsert one bounded apiary seam (`upsertApiarySeam`, max 40) | source-verified | pass |
| Executed - briefing | `planHiveMove` validates distance `0..500` km, field existence, and `contractId` (accepted and naming the colony), caps at 32 plans, allocates `HMP-<year>-<day>-<n>` and writes `standPlanId`/`fieldId` into the seam | source-verified | pass |
| Effective | `assessHiveSiting` prices stock/water/spray hazards; `geographyForageFactor` converts distance/water/shade/windbreak into a multiplier; `bloomBonusForField` drives nectar; tick consumes them (`src/farmbench/engine/bees.ts#createApiarySystem`) | source-verified | pass |
| Observable / recoverable | `STAND_PLAN_REQUIRED` names the enabling argument and the `plan_move` flow (`registry-apiary-upkeep.ts#requireStandPlan`); unplanned moves log `HIVE_MOVE_STRESS` via `withHiveMoveStressNotice` | source-verified | pass |
| Durable | colony, seam and plan state persist on `FarmState`; the high-water mark survives colony loss | source-verified | pass |

## Trace

- Public tool/action: `manage_bees action=establish`, `place`, `reposition`,
  `plan_move`.
- Registration: `src/farmbench/tools/livestock/apiary.ts:46` (exactly one
  `manage_bees` entry; no shadow registration found by grep).
- Dispatch: `invokeApiaryTool` -> `manageBees` ->
  `registry-livestock-bees.ts#manageBeesCore` -> `manageApiaryUpkeep` /
  `planHiveMove` / `manageBeesPlace` / `manageBeesReposition`.
- Engine mutation: apiary array append, seam upsert, hive-move plan append,
  ledger posting, `extendedSystems.apiaryColonyHighWater`.
- Observation: `apiaryQuality` publishes `geographyBasis`, `sitingHazardFactor`,
  `driftExposureFactor`; the projection publishes bloom/cut blackout.
- Ledger/NAV: hive cost is capitalized in the `apiary` account and valued by
  `scoreFarmRun` (`src/farmbench/engine/scoring.ts`, `apiary` bucket).

## Notes

- Hazards are priced, not blocked (`assessHiveSiting` returns `allowed: true` with a
  hazard factor), which matches the documented design of siting trade-offs.
- `repositionCost` reads caller `labourRateCentsPerHour`
  (`registry-livestock-bees-actions.ts:152`), a key the generated closed schema does
  not admit (HNY-08).
