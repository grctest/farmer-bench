# 05 Partial coverage

## Scope

Is a zone commit refused until its coverage is fully applied?

## Implementation

`src/farmbench/engine/scheduler/zone-commit.ts#applyZoneCompletion` calls
`isZoneComplete(order, zoneId)` first and throws
`TypeError('cannot commit incomplete zone …')` unless
`zoneProgressOf(order, zoneId) >= 100`.
`src/farmbench/engine/scheduler/work-orders.ts#commitZone` repeats the same
check.

On the live path, `newlyCompletedZones(order, advanced)` only returns zones
whose progress crossed 100 in that advance, so the scheduler never calls
`applyZoneCompletion` on a partial zone; a partial advance simply advances
coverage and asks for more hours. The `ZONE_COMPLETE` notice is emitted only
when the commit lands (observed in `probes/probe-zone-commit-live.seed1.ts` at
tick 17 for `Z-01`, then tick 18 for `Z-02`).

## Probe evidence

`probes/probe-zone-commit-engine.seed1.ts`:

```
zoneProgress before attempt: { "Z-01": 100, "Z-02": 0 }
partialCoverage.refused: "TypeError: cannot commit incomplete zone Z-02"
```

`probes/probe-zone-commit-live.seed1.ts` shows the mid-order state at tick 17:
`Z-01` 100% (committed), `Z-02` 57.01% (not committed), no `ZONE_COMPLETE`
notice for `Z-02` until tick 18.

## Result

**Works.** Partial coverage is refused, and coverage is only committed at the
100% boundary.
