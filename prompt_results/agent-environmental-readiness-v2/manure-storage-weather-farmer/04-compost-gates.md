# Stage 4 — Compost gates

Finished compost passes setback and winter gates only with a state-issued variance; a caller boolean is ignored. **Works.** [source-verified]

- `applyFinishedCompost` requires `windrow.cured`, applies the soil amendment, then runs `manureSetbackCheck(...)` from field distances/water class; on breach it cuts efficacy and records a `manure_runoff` violation — `src/farmbench/engine/manure-storage.ts:795-852`.
- Winter: `varianceActive = manureVarianceActive(state, clock.yearIndex)` — a **state-derived** authority; the assessment is built with `emergencyDnrVariance: true` only when that authority says so, and `if (winterProhibited && !varianceActive)` halves efficacy and records `manure_window` — `manure-storage.ts:853-873`. No caller-supplied boolean is read.
- Nutrients use the windrow's `feedstockSpeciesId` profile (`manureProfileIdForSpecies`) rather than a hardcoded beef label, and the finished-mass shrink (`finishedKg/lostKg`) is carried through — `manure-storage.ts:725-729,853-895`.
- Gap (F3): the winter weather probe uses `dailyWeather('farmbench', clock.day)` with a **hardcoded seed** (`manure-storage.ts:855`), so frozen/snow gating can diverge from the seeded season used elsewhere in the run.
- Design intent: `lat.md/environmental-systems.md#Manure application` states variance must be state-issued and caller booleans ignored. [committed-artifact]
