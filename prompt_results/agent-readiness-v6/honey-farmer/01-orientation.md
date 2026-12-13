# Stage 1 - Orientation (discovery and observation)

Can an apiary-only agent see colony strength, mite/withdrawal state, split readiness,
winter risk, bloom calendar, buyer standing, and the next enabling tool?

**Stage verdict: functional with gaps** (HNY-01: no apiary profit-lever or margin view).

## Evidence matrix

| Gate | Evidence | Class | Status |
|---|---|---|---|
| Exposed - `get_apiary_quality` | `src/farmbench/tools/registry/foundation.ts:189` (single entry, domain `apiary`, action `get_quality`); handler `apiaryQuality` at `foundation.ts:757` | source-verified | pass |
| Exposed - `get_bee_treatment_guard` | `src/farmbench/tools/livestock/bees.ts:23` (domain `bees`, phase `*`) | source-verified | pass |
| Exposed - `manage_bees inspect` | `src/farmbench/tools/livestock/apiary.ts:46`; `inspect` branch in `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBeesCore` | source-verified | pass |
| Exposed - `get_observation` apiary section | `src/farmbench/engine/observe.ts:2401` (`apiary?: readonly ApiaryObservation[]`), built at `observe.ts:3782-3809` | source-verified | pass |
| Exposed - `get_profit_levers` | `src/farmbench/tools/registry/profit-levers.ts` has no apiary lever | source-verified | gap (HNY-01) |
| Reachable | `get_apiary_quality` is a read-only `get_` tool with no opening-state prerequisite; `inspect` defaults to all colonies | source-verified | pass |
| Executed | handler reads only persisted state; no caller grade/price is accepted | source-verified | pass |
| Effective | grade is `honeyGradeFromHiveState` over persisted moisture/purity/residue/smoke/health; standing from `entry.buyerStanding` or `buyerStanding()`; `winterRisk` from `deriveWinterRisk`; `splitReady`/`splitBlockers` from `splitGate`; withdrawal countdown from `honeyWithdrawalUntilTick` | source-verified | pass |
| Observable / recoverable | projection exposes `enablingTool` (`manage_bees action=split` only when the gate is ready and the reference validates), nectar-window blackout with `enablingTool`, water stress, dearth, drift exposure | source-verified | pass |
| Settled / durable | read-only; no mutation | source-verified | pass |

## Trace

- `get_apiary_quality` is registered once (`foundation.ts:189`) and dispatched through
  `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts`), filtered by
  `availableToolsForState` (no `available`/`prerequisite` predicate on this entry).
- The handler (`apiaryQuality`, `foundation.ts:757`) derives, per colony:
  `honeyGrade`, `honeyMoisturePct`, `honeyFloralPurityPct`, `buyerStanding`,
  `extraction` (`apiaryExtractionLabour`), `chainAudit`, `healthPct`, `population`,
  `honeyKg`, `miteLevel`, `queenStatus`, `beeFeedTicksRemaining`,
  `honeyWithdrawalUntilTick`, `honeyWithdrawalActive`, `placement`, `splitReady`,
  `splitBlockers`, `winterRisk`, `geographyBasis`, `forageDearthTicks`, `choreCount`,
  `choreCapacityBound`, `inBloom`, `waterL`, `waterStressed`, `forageIndex`,
  `varroaSeasonFactor`, `miteDynamics`, `droughtSeverity`, `smokeTaintPct`,
  `sitingHazardFactor`, `driftExposureFactor`, `storedGrade`, `storageLossPct`,
  `storageTempC`, `storageHumidityPct`, `enablingTool`.
- `get_bee_treatment_guard` (`bees.ts:23`) publishes `miteLevel`, `healthPct`,
  `honeyKg`, `supersOn`, `condemns`, `inWithdrawal`, `withdrawalDaysRemaining`,
  `honeySaleBlocked`, `lotHoldActive`, `standingHit`, and an `enablingTool`.
- `manage_bees inspect` returns each colony plus `projection`
  (`apiaryObservationProjection`) and `condition`
  (`registry-livestock-bees.ts#manageBeesCore`).
- `get_observation` publishes the apiary alert rows `apiary_taint:<colony>:<grade>` and
  `apiary_hold:<colony>:<tick>` (`observe.ts:3782-3809`) with enabling-tool hints.

## Gaps

- No apiary entry in `get_profit_levers`, and no enterprise margin/margin-alert
  observation exists (HNY-01). An apiary-only agent can see colony state but cannot see
  apiary revenue, cost, or margin as one number.
