# Stage 3 - Forage restriction

**Agent goal:** a smoke flag reduces bee flight / forage index in the simulation.

## Evidence matrix

| Field | Evidence |
|---|---|
| Tool / schema | no tool; apiary tick |
| Registration / availability | `createApiarySystem` (`src/farmbench/engine/bees.ts:971`) |
| Handler | `forageIndex` (`src/farmbench/engine/apiary-quality.ts:398`) |
| Engine mutation | nectar flow scaled by `forageWeather` (`src/farmbench/engine/bees.ts:1210`) |
| Scheduler / Night caller | apiary TickSystem |
| Persisted state / invariants | honey and health |
| Observation / alert | forage index in observation / quality |
| Ledger / NAV | honey value |
| Source symbol | `src/farmbench/engine/apiary-quality.ts:62` (`smokeForageFactor`) |
| Evidence class | source-verified |

## Trace

The apiary tick resolves `smokeIndex` from the cached work window or the wildfire event
(`src/farmbench/engine/bees.ts:1041`) and passes it into `forageIndex` (`:1206`).
`smokeForageFactor` is 1 up to 35 and falls linearly to 0 at 100
(`src/farmbench/engine/apiary-quality.ts:62`). Nectar flow is multiplied by `forageWeather`
(`src/farmbench/engine/bees.ts:1233`), so heavy smoke suppresses honey gain. The same reduced
forage index feeds the contract settlement forage scale (`:1636`), so it also discounts
pollination payouts.

## Stage gates

- Exposed: through the index readout.
- Reachable: yes.
- Executed: yes.
- Effective: yes - fewer nectar and lower contract forage.
- Observable/recoverable: index visible; no direct recovery besides clean air.
- Settled/durable: reflected in honey.
- Repeatable/economical: per tick.

**Verdict: fully functional.**
