# Stage 3 - Block

**Verdict: Fully functional.**

## Evidence matrix

| Item | Evidence |
| --- | --- |
| Fails cleanly without tile | `NOT_FOUND` + `install_tile` - `src/farmbench/engine/water-operations.ts:684-694` (source-verified) |
| One persisted blocked state | Tool layer calls `setOutletBlocked(field.drainage, blocked)` - `src/farmbench/tools/registry/water-operations.ts:288-298`; `src/farmbench/engine/tile-drainage.ts:170-177` (source-verified) |
| Engine validator does not mutate | `setDrainageBlocked` returns the original `state` intentionally - `water-operations.ts:695-699`; documented at `registry/water-operations.ts:286-287` (source-verified) |
| Effect on drainage | Blocked outlet throttles to 0.25x - `tile-drainage.ts:192` (source-verified) |
| Effect on blowout risk | Blocked outlet adds +0.08 probability - `tile-drainage.ts:491` (source-verified) |
| Observation | `outletBlocked` projected - `registry/infrastructure.ts:928`; `observe-views.ts:2223-2225` (source-verified) |

## Trace

`block` -> `setDrainageBlocked` validates -> `setOutletBlocked` writes
`outletBlocked: true` -> `effectiveDrainageCoefficientMmPerDay` applies 0.25x and
`tileBlowoutProbability` raises risk. `unblock` reverses it.
