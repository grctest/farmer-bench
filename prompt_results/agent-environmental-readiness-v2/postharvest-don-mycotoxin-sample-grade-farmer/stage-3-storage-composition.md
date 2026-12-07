# Stage 3 - Storage composition

Does `mycotoxinRiskIndex` combine moisture, temperature and hours into a bounded index from state?

## Verdict: Fully functional (helper); caller fidelity is covered under MYC-01

## Evidence matrix

| Check | Result | Evidence | Class |
|---|---|---|---|
| Bounded 0-100 | `Math.min(100, Math.max(0, ...))` | `src/farmbench/engine/drying.ts:945-954` | source-verified |
| Moisture term | `max(0, effectiveMoisture - 14)` | `src/farmbench/engine/drying.ts:943` | source-verified |
| Temperature term | `max(0, grainTemperatureC - 10)` | `src/farmbench/engine/drying.ts:944` | source-verified |
| Hours term | `storageHours` validated finite/non-negative | `src/farmbench/engine/drying.ts:932-934,951` | source-verified |
| Profile coefficient | `mycotoxinCoefficientForProfile` | `src/farmbench/engine/drying.ts:952` | source-verified |
| Field DON composition | `donAdjustedMycotoxinRisk(index, donRiskPct)` | `src/farmbench/engine/drying.ts:955-961` | source-verified |
| DON is a max, not additive | `Math.max(baseRiskIndex, fieldRisk)` | `src/farmbench/engine/crop-quality.ts:1873-1885` | source-verified |
| Input validation | moisture/hours/temperature ranges enforced | `src/farmbench/engine/drying.ts:924-934` | source-verified |

## Per-stage trace

- **Tool / schema:** pure engine function exported through `public/engine.ts:623`.
- **Registration / availability:** public engine API.
- **Handler:** `mycotoxinRiskIndex`.
- **Engine mutation:** none (pure).
- **Scheduler / Night caller:** called by storage/readout/settlement paths.
- **Persisted state / invariants:** output [0,100].
- **Observation / alert:** index surfaced in lot readouts.
- **Ledger / NAV:** feeds grade, which feeds price.

## Notes

The composition itself is a single bounded authority. The defect is not here - it is that callers pass a literal temperature or omit the profile (MYC-01, MYC-02).
