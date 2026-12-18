# Stage 1 - Orientation

Question: can the agent see mite load, season and treatment windows before
damage? Evidence is source-verified; no runtime probe was run.

## What works

- `get_bee_treatment_guard` is registered (`src/farmbench/tools/livestock/bees.ts`
  19-92, phase `*`) and reports `miteLevel`, `healthPct`, `honeyKg`, `supersOn`,
  `condemns`, `inWithdrawal`, `withdrawalDaysRemaining`, `honeySaleBlocked`,
  `lotHoldActive`, `standingHit` and an `enablingTool`. Without `colonyId` it
  uses the first honey-bearing colony (32-35).
- `get_apiary_quality` (`src/farmbench/tools/registry/foundation.ts` 189-194,
  handler `#apiaryQuality` 778-900) publishes per colony: `miteLevel`,
  `varroaSeasonFactor`, `miteDynamics` (`accumulatedMiteGrowth`,
  `predictedThresholdDay`, `treatmentWindowOpen`, `withdrawalUntilTick`),
  `honeyWithdrawalUntilTick` / `honeyWithdrawalActive`, `winterRisk`, the split
  gate and storage/forage state.
- The apiary observation slice (`src/farmbench/engine/observe-views.ts`
  4372-4491) publishes the same season factor, `miteDynamics`, `winterRisk`,
  bloom calendar and a `holdCountdown`; the shape is declared in
  `src/farmbench/engine/observe.ts#ApiaryObservation` (1662-1727).
- Observation alerts (`src/farmbench/engine/bees.ts#apiaryAlerts` 842-966)
  cover mite watch, honey withdrawal, starvation, split readiness, dead/queenless
  colonies and water stress.
- Season context is available: day of year and daily weather ride the same
  clock/weather reads the colony tick uses (`bees.ts` 1064-1073), and the
  apiary bloom calendar is published per colony (`observe-views.ts` 4448-4462).

## Gaps for an agent

- `predictedThresholdDay` is always null in both readouts
  (`foundation.ts` 878, `observe-views.ts` 4465) - the agent cannot see days to
  the 0.5 damage gate (Medium, see M2).
- `treatmentWindowOpen` uses 0.3 in `get_apiary_quality` (`foundation.ts`
  879-882) and 0.25 in the observation (`observe-views.ts` 4466-4469) - the
  same field disagrees (Low, L4).
- `varroaSeasonFactor` includes the weather thermal term in
  `get_apiary_quality` but not in the observation or the mite alert
  (`foundation.ts` 874-875 vs `observe-views.ts` 4424-4425, `bees.ts` 881)
  (Low, L3).
- `get_apiary_quality`'s description omits the mite/season/treatment fields it
  returns, and its `enablingTool` only ever names split (`foundation.ts`
  189-194, 897); the withdrawal alert has no enabling tool (`bees.ts` 937-943)
  (Low, L6).
- Doc drift: `lat.md/livestock.md` line 55 calls
  `apiaryObservationProjection` the mite/winter-risk evidence path, but that
  function (`apiary-quality.ts` 1198-1313) returns no mite or winter-field at
  all; those are assembled in `observe-views.ts`.

## Verdict

**Exposed and functional** for orientation. The agent can read mite load, the
season factor, withdrawal state and winter risk; the remaining gaps are
consistency and projection, not reachability.
