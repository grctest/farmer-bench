# Stage 6 — Standing and yield (beekeeper-coordination-bloom-spray farmer)

**Purpose.** Is standing docked and is the bee-hazard yield factor passed live colonies?

## What works

Standing: `beekeeperFallout` returns `standingHit:12`/`feeDockShare:0.25` for adjacent + bloom spray + uncoordinated, else zero (`apiary-quality.ts:913-930`). `createApiarySystem` accumulates `beekeeperHit` and posts complaints to the beekeeper neighbour via `recordNeighbourComplaint` (`bees.ts:1517-1521,1672-1686`); standing is also derived from delivered contracts (`withDerivedApiaryStanding`, `:1608-1612`). Yield: `beeHazardYieldFactor` (`crop-quality.ts:1709-1715`) returns 0.88 when a bloom insecticide pass coincides with foraging colonies, and `crop-completion-harvest.ts:965-981` passes `coloniesForaging` computed from **live** `state.apiary` entries (`population > 0` and active contract colony ids). The stale "placeholder colonies" claim no longer reproduces. `source-verified` + `runtime-probed`.

## What is broken / missing

**OPEN F36-03 (MEDIUM) — bee-hazard factor uses a boolean, not a dose.** `crop-quality.ts#beeHazardYieldFactor` accepts `sprayedAtBloom` and `coloniesForaging` booleans and returns a flat 0.88; runtime probe shows 1 colony and 100 colonies both yield 0.88. So a single forager and a full apiary are docked identically, and coordination/health strength do not grade the loss. `source-verified` + `runtime-probed`.

## How to fix

Pass `effectiveHives` (count/health/placement-weighted) into `beeHazardYieldFactor` and return a graded factor (e.g. interpolate 1 → 0.88 by foraging-colony dose), so strong coordination and weak colonies change the yield outcome.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **functional with documented gaps** against current source: Standing docked; bee-hazard factor passes live colonies but as a boolean. Governing symbols re-verified in `src/`: `driftExposureForPlacement`, `POLLINATOR_LOW_DRIFT_MIN_BUFFER_M`, `certificationLowDriftTicketRecorded`, `PESTICIDE_STORAGE_CENTS_PER_L`. Leading caveat: [Medium] the bee-hazard yield factor is still a flat boolean and notice protection is field-wide.
