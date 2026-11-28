# Stage 1 — Orientation

The agent must see the expected rainfall regime and water baseline before committing fieldwork.

**Design intent:** `lat.md/weather.md#Daily weather` and `#Climate regimes` say seeded daily weather, the Ames anchor and a catalog-backed multi-year regime are single-source truth; `lat.md/tool-domains.md` and `lat.md/tool-catalog.md#Observation and memory` define the read surface; `lat.md/design-decisions.md#Determinism first` requires replayable seed/day draws.

**What works (source-verified):** `get_climate` (`src/farmbench/tools/registry/advanced-systems.ts:1794-1820`) returns the active regime, bounded history and catalog definition; `buildObservation` (`observe.ts`) publishes field water state via `observe-views.ts`; `weatherForRunDay` (`weather.ts:1586-1610`) is the shared day resolution used by agronomy. `seasonPrecipMm` is now published on field observations (`observe-views.ts:1880-1881`).

**What is broken (source-verified, Low):** the `get_climate` description at `advanced-systems.ts:1800` still says it "Returns an empty regime when the run is still in neutral year zero," while `weather.ts:1583-1585` states year zero reports a real regime. The tool output is correct; only the published description misleads an agent.

**Fix:** rewrite the description to match the live behavior (regime installed by `advanceClimateState`, neutral only when genuinely absent). See F-5 in `findings-and-fixes.md`.

**Verdict:** orientation is functional; one stale description.
