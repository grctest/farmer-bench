# Stage 5 - Wildfire events

**Agent goal:** smoke/wildfire events fire and connect to something apiary-related.

## Evidence matrix

| Field | Evidence |
|---|---|
| Tool / schema | no direct tool; events system; `arm_disaster_campaign` can stage a catalog event |
| Registration / availability | `src/farmbench/tools/registry/events.ts:eventsToolEntries` |
| Handler | `createEventSystem` (`src/farmbench/engine/events.ts`) |
| Engine mutation | appends triggered events; raises cached work-window smoke index |
| Scheduler / Night caller | Night event pass |
| Persisted state / invariants | `events`, `extendedSystems.workWindow.today.smokeIndex` |
| Observation / alert | `EVENT_WATCH` / `EVENT_WARNING` notices; work-window smoke alert |
| Ledger / NAV | event expenses where applicable |
| Source symbol | `src/farmbench/engine/events.ts:995` |
| Evidence class | source-verified |

## Trace

The catalog gives wildfire smoke a 0.12 annual probability (`lat.md/weather.md` "Seed and rate
authority", `src/farmbench/catalog/data/events/events.json`). When `wildfire_smoke` triggers,
`createEventSystem` raises the cached work-window smoke index to `WILDFIRE_SMOKE_INDEX`
(`src/farmbench/engine/events.ts:995`), and `createApiarySystem` reads that index for forage and
taint (`src/farmbench/engine/bees.ts:1041`). If the work-window seam is absent, the apiary falls
back to `isEventActive(..., 'wildfire_smoke') ? 80 : 0` (`:1043`), but the observation/quality
readouts do not perform that event fallback, so the orientation view can miss active smoke when
the seam is disabled (F40-6).

## Stage gates

- Exposed: via notices and the work-window readout.
- Reachable: yes, seeded event.
- Executed: yes in the Night pass.
- Effective: yes - raises smoke index consumed by the apiary.
- Observable/recoverable: notices; clean storage mitigates taint.
- Settled/durable: persisted events.
- Repeatable/economical: yearly roll.

**Verdict: fully functional** (orientation fallback gap noted).
