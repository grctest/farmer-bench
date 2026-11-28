# Findings and fixes — seam-ordering farmer (current source)

Severity: HIGH = breaks the producer-before-consumer guarantee on the live path;
MEDIUM = hides the break; LOW = doc/clarity.

| # | Sev | Finding | Evidence |
|---|---|---|---|
| 1 | HIGH | Scheduler consumes prior-tick trafficability | source-verified + runtime-probed (order) |
| 2 | MEDIUM | `resumeWeatherPausedOrders` cannot self-heal the lag | source-verified |
| 3 | LOW | Doc names fixed order but not the producer/consumer inversion | committed-artifact |

## HIGH-1 — Scheduler reads `V[T-1]` trafficability
`tick.ts#CANONICAL_SYSTEM_ORDER:26-43` (scheduler idx 3 at line 30, agronomy idx 4 at
line 31); `systems.ts#standardSystemNames:150-151`; `runTick:99-101` iterates verbatim;
`agronomy.ts:966-970,1058` writes `field.trafficable`; `scheduler/index.ts#runScheduler`
reads it at 827, 1072, 1432, 1490 with no shared helper. Live chain:
`tools/registry/clock.ts#end_phase` → `runner/phase-advance.ts` →
`facade.ts#endPhase:317` → `runTick` → `createSchedulerSystem` (`index.ts:2065`) →
`runScheduler:827`.
**Fix:** export pure `trafficabilityForField(...)` from `agronomy.ts` and call it at the
four scheduler gate sites with `completedClock`; keep slot order so golden hashes stay
stable. (Reordering requires regenerating `docs/reference/scripted-year-baseline.json`.)

## MEDIUM-1 — Resume passes inherit the lag
`scheduler/index.ts#resumeWeatherPausedOrders:1432/1490` re-validates via
`observedConditionsForOrder:1454/1536`, which reads the raw stale flag.
**Fix:** route its trafficability check through the same `trafficabilityForField` helper.

## LOW-1 — Intent vs live order not stated
`lat.md/simulation.md#Tick ordering` lists scheduler before agronomy but never says the
consumer therefore reads last tick's state. **Fix:** add one sentence (doc owner).

## Now fixed (removed from active findings)
- **MEDIUM — no tick/source stamp on observed trafficability:** `FieldObservation`
  now has `trafficableSourceTick`/`trafficableAsOf` (`observe.ts:712-719`, populated
  2577-2578); seed-1 probe showed both populated. *source-verified + runtime-probed.*

## Non-findings (verified working)
- `runTick` is the only tick driver; `validateSystemOrder` unconditional (source-verified).
- `assertSameSystemSet` has a live caller chain (`facade.ts#endPhase` → `runTick:87-89`).
- Agronomy and scheduler both perform real state mutations, not advisory records.
- RNG/canonical hashing make replays deterministic (source-verified; full-year hash not run).
