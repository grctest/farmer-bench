# Stage 1 - Orientation

**Agent goal:** see colony strength, feed stores, queen status and mite load before winter.

## Evidence matrix

| Field | Evidence |
|---|---|
| Tool / schema | `get_apiary_quality`, `get_bee_treatment_guard`, apiary observation alerts |
| Registration / availability | `get_apiary_quality` is entry `foundation.ts:160`; guard is `bees.ts:19` (domain `bees`, phase `*`) |
| Handler | `apiaryQuality` (`src/farmbench/tools/registry/foundation.ts:728`), guard `invoke` (`src/farmbench/tools/livestock/bees.ts:29`) |
| Engine mutation | none - both are read-only |
| Scheduler / Night caller | none (read path); alerts come from `apiaryAlerts` (`src/farmbench/engine/bees.ts:844`) |
| Persisted state / invariants | reads `ApiaryState` fields validated by `assertApiaryDepth` (`src/farmbench/engine/state/invariants-livestock.ts:423`) |
| Observation / alert | `get_apiary_quality` returns health, population, honey, mite, queen, feed ETA, winter risk, season factor; alerts cover dead, water, health<50, mite, smoke, queenless, feed ETA, withdrawal, dearth, split |
| Ledger / NAV | none |
| Source symbol | `src/farmbench/tools/registry/foundation.ts:789` (`apiaryQuality` payload), `src/farmbench/engine/bees.ts:844` (`apiaryAlerts`) |
| Evidence class | source-verified |

## Trace

The quality readout publishes `healthPct`, `population`, `honeyKg`, `miteLevel`, `queenStatus`,
`beeFeedTicksRemaining`, `honeyWithdrawalActive`, `winterRisk` (`deriveWinterRisk`),
`varroaSeasonFactor`, `miteDynamics`, `smokeTaintPct` and `forageIndex`
(`src/farmbench/tools/registry/foundation.ts:789`). The treatment guard reports live mite load,
honey on the hive, whether a forced treatment would condemn supers, withdrawal days remaining and
standing hit (`src/farmbench/tools/livestock/bees.ts:64`).

Alerts are actionable and name an enabling tool for feed, water, mite, dearth and split
(`src/farmbench/engine/bees.ts:844`). One consistency gap: the quality tool's `forageIndex`
omits the smoke index while the observation projection passes it - recorded under the smoke lens.

## Stage gates

- Exposed: yes (two read tools plus alerts).
- Reachable: yes (registry entries).
- Executed: read-only.
- Effective: yes, values are state-derived.
- Observable/recoverable: yes, alerts name enabling tools.
- Settled/durable: n/a.
- Repeatable/economical: free reads.

**Verdict: fully functional** for orientation.
