# Stage 3 - Protection and climate

Persona: high-input premium flower farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| Protected structures are buildable assets | source-verified | `src/farmbench/engine/protected-cultivation.ts#buildProtectedStructure`, `#PROTECTED_STRUCTURES` | Greenhouse 6,000,000c/ac (1.35x yield, 900c/night), high tunnel 2,400,000c/ac (1.18x), nursery, cold frame; max 20 |
| Structure raises yield and buffers frost | source-verified | `src/farmbench/engine/protected-cultivation.ts#protectedYieldFactor`, `#frostBufferC` | Live callers in `src/farmbench/engine/agronomy.ts` and `#water-operations.ts` |
| Night energy is posted | source-verified | `src/farmbench/engine/protected-cultivation.ts#advanceProtectedNight` | Posts nightly energy |
| Greenhouse climate can be enabled and set | source-verified | `src/farmbench/engine/greenhouse-climate.ts#enableGreenhouseClimate`, `#setGreenhouseClimate` | Modes vent/heat/closed |
| Climate runs at Night and charges utilities | source-verified | `src/farmbench/engine/greenhouse-climate.ts#advanceGreenhouseNight`; `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | Owner-only farms also drift humidity and pay energy |
| Humidity raises disease | source-verified | `src/farmbench/engine/greenhouse-climate.ts#greenhouseDiseaseFactor`, `#MOLD_HUMIDITY_THRESHOLD` (78%) | Blends inside/outside RH at 0.35 when venting, 0.12 otherwise |
| Controller faults recover | source-verified | `src/farmbench/engine/greenhouse-climate.ts` (0.4% seam-nights, 7 days, 2,500c service) | Fault is visible and repairable |
| Climate energy is a real cash decision | source-verified | `src/farmbench/engine/greenhouse-climate.ts#CLIMATE_ENERGY_CENTS` (400 vent / 2,400 heat / 800 closed) | Posts per night |
| Flower-specific climate rules | source-verified (absence) | `src/farmbench/engine/crop-zones.ts#floweringHeatGroup` has flower heat rules, but `greenhouse-climate.ts` has no flower branch | Generic weighting only |

## Trace

- Public tool/action + schema: `build_protected_structure`, `manage_greenhouse` (`enable`, `climate`, `scout`, `release_beneficial`), via `cropAnimalExpansionToolEntries`/`greenhouseToolEntries`.
- Registration/availability: field_work domain; climate requires an installed protected structure.
- Handler: `buildProtectedStructure`, `enableGreenhouseClimate`, `setGreenhouseClimate`.
- Engine mutation: structure on field; greenhouse seam (climate mode, humidity, energy); disease pressure into agronomy.
- Scheduler/Night: `advanceProtectedNight`, `advanceGreenhouseNight` in `runNightDomainPasses`.
- Persisted state/invariants: `assertGreenhouseState` (bounds), structure condition.
- Observation/alert: climate readout, disease and scouting alerts.
- Ledger/NAV: structure capital to NAV; nightly utilities debit; service costs.
- Repeatability: climate persists across the season; structure can fail and be repaired.

## Gate verdict

Exposed: yes. Reachable: yes (capital-gated). Executed: yes. Effective: yes (yield, frost buffer, disease, energy). Observable: yes. Settled: yes. Repeatable: yes.

Stage verdict: fully functional generically (source-verified); F94-02 records the absence of flower-specific climate/grade coupling.
