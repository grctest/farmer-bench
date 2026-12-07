# Stage 6 — Standing and yield

Is standing docked, and is the hazard factor passed live colonies?

Verdict: **Partially functional.** Standing fallout is real, but the hazard factor is a flat boolean. Evidence class: source-verified.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Tool/schema | N/A (engine) | — |
| Registration/availability | Live | `bees.ts`, `crop-quality.ts`, `crop-completion-harvest.ts`. |
| Handler | Live | `beekeeperFallout` (`src/farmbench/engine/apiary-quality.ts:1009-1026`); `beeHazardYieldFactor` (`src/farmbench/engine/crop-quality.ts:2036-2042`). |
| Engine mutation | Live | `beekeeperHit` → standing (`bees.ts:1159`); `diseaseFactor *=` (`crop-completion-harvest.ts:1096-1099`). |
| Scheduler/Night caller | Live | Nightly apiary; harvest completion. |
| Persisted state/invariants | Live | Buyer standing persisted (`registry-livestock-sales.ts:1626-1668`). |
| Observation/alert | Live | `buyerStanding` (`observe-views.ts:2755`). |
| Ledger/NAV | Live | Fee dock on contract settlement (`bees.ts:1644-1648`). |

## Per-stage trace

- `beekeeperFallout` docks 12 standing and 25% of the pollination fee when hives are adjacent, a bloom spray occurred and it was uncoordinated (`src/farmbench/engine/apiary-quality.ts:1014-1020`).
- `beeHazardYieldFactor` returns 0.88 when `sprayedAtBloom && coloniesForaging`, else 1 (`src/farmbench/engine/crop-quality.ts:2036-2042`).
- `nearestSensitiveNeighbour` feeds hive siting distance (`src/farmbench/engine/community.ts:899`; `bees.ts:1101-1109`).

## Gaps

- `beeHazardYieldFactor` takes two booleans; it is not passed colony counts or strength, so one foraging hive and thirty lose the same 12% (`crop-completion-harvest.ts:1084-1099`). See [F36-01](findings-and-fixes.md).
- Contract fallout hardcodes `hivesAdjacent: true` (`bees.ts:1623`), so a bloom-spray breach docks standing even when no hive is near the field. See [F36-02](findings-and-fixes.md).
- The daily fallout treats any in-nectar-season spray as a bloom spray (`bees.ts:1153-1156`), which is conservative but not stage-accurate. See [F36-05](findings-and-fixes.md).
