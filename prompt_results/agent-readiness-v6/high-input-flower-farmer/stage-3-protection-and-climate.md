# Stage 3 — Protection and climate

**Verdict: fully functional.** Structures are capitalised and NAV-bearing, greenhouse climate modes are persisted, and the Night paths read them for disease and frost.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `build_protected_structure`, `manage_greenhouse` `enable`/`climate` (`vent`/`heat`/`closed`) | source-verified |
| Reachable | pass | cash for capital, structure id, climate prerequisites | source-verified |
| Executed | pass | `buildProtectedStructure` (`protected-cultivation.ts:210`), `enableGreenhouseClimate` (`greenhouse-climate.ts:103`) | source-verified |
| Effective | pass | `advanceProtectedNight` (293), `advanceGreenhouseNight` (378), `protectedYieldFactor` (127), `frostBufferC` (93), `greenhouseDiseaseFactor` (207) all have live callers in agronomy/Night | source-verified |
| Observable | pass | structure status, climate readout, disease factor |
| Settled/durable | pass | capital posted once, structure persists, energy postings, `assertGreenhouseState` invariant | source-verified |

## Trace

- Engine: `buildProtectedStructure`, `advanceProtectedNight`, `protectedYieldFactor`, `frostBufferC` (`protected-cultivation.ts`), `enableGreenhouseClimate`, `advanceGreenhouseNight`, `greenhouseDiseaseFactor`, `greenhouseDiseaseFactorForDay` (`greenhouse-climate.ts`).
- Night caller: `createLaborSystem`/`runNightDomainPasses` and the agronomy tick read `frostBufferC` (`agronomy.ts:1875,2139`), `protectedYieldFactor` (`agronomy.ts:1847`).
- Persisted state: structures, climate setpoints.
- Observation: disease factor in the greenhouse view (`observe-views.ts:3697`).
- Ledger/NAV: structure capital in NAV.

## Notes

Vent/heat/closed change humidity and disease, heat consumes energy, and frost buffer reduces kill risk. The paid inputs are not cosmetic.
