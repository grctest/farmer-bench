# Stage 2 - Seedbank and carryover

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - agronomy tick, no tool needed |
| Reachable | Pass |
| Executed | Pass (source) - `createAgronomySystem` advances both |
| Effective | Pass (source) - escapes raise, sprays/mechanical lower, cover lowers, carryover decays |
| Observable/recoverable | Pass - field chemical state readout |
| Settled/durable | Pass (source) - persists across the year boundary |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Agronomy calls the seedbank tick | `src/farmbench/engine/agronomy.ts:1481` | SV |
| Growth is per day, control is per call | `src/farmbench/engine/soil.ts#advanceWeedSeedbank` (lines 1260-1277) | SV |
| Agronomy passes `controlled:false` and `days: 1/AGRONOMY_TICKS_PER_DAY` | `src/farmbench/engine/agronomy.ts:1481-1490` | SV |
| Spray completion reduces the seedbank by efficacy | `src/farmbench/engine/crop-operations.ts:1171-1190` | SV |
| Mechanical completion reduces by `mechanicalSeedbankAfter` | `src/farmbench/engine/crop-operations.ts:1780-1797` | SV |
| Carryover decays with organic matter and elapsed days | `src/farmbench/engine/soil.ts#decayHerbicideCarryover` (called at `agronomy.ts:1493`) | SV |
| Projection uses fixed escape/control assumptions | `src/farmbench/engine/soil.ts#projectWeedSeedbank` (lines 1284-1330) | SV |

## Trace

- Tool: none (tick).
- Availability: n/a.
- Handler mutation: field `weedSeedbank`, `herbicideCarryover`.
- Night: agronomy.
- Persisted state: bounded 0..1 by `assertFieldChemicalState`.
- Observation: alerts.
- Ledger/NAV: indirect through yield.
- Rejection: n/a.

## Notes

The live tick and the projection share the nightly helper but not the event assumptions; see `F41-02`.
