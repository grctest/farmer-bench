# Stage 3: Local nutrient deposit

Drive `applyFertilizerToZones` on half the field at double rate: does only the worked zone gain N/P/K and burn locally?

Verdict: **Partially functional.**

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `applyFertilizerToZones` (`spatial-nutrients-spray-health.ts:523`). |
| Reachable | Yes | `crop-zone-commit.ts:699` from `applyZoneDECommit` (`:191`). |
| Executed | Yes | On each `ZONE_COMPLETE` for a fertilize order. |
| Effective | Partial | Only `targetZoneIds` gain nutrients (`:560-570`); no burn is computed here. |
| Observable/recoverable | Partial | Zone soil via zone detail; burn only via grid `qDayByZone`. |
| Settled/durable | Yes | Written to `zoneSoils` (`crop-zone-commit.ts:871-886`). |
| Repeatable/economical | Yes | Deterministic. |

## Per-stage trace

- Tool/schema: `fertilise_field` with `zoneId`/`zones[]`.
- Registration/availability: `crop-zone-commit.ts#applyZoneDECommit`.
- Handler: `applyFertilizerToZones` (`:523-583`).
- Engine mutation: `applyNutrientFlux` per targeted zone (`:564-568`), written to `zoneSoils`.
- Scheduler/Night caller: `scheduler/index.ts:2454-2476` (unzoned fan-out) and `:1058-1084` (zone completion).
- Persisted state/invariants: `field.zoneSoils`.
- Observation/alert: no burn flag.
- Ledger/NAV: zone soil feeds `toZonePlots` fallback (`crop-zone-commit.ts:829`) for later operations.
- Source symbol: `spatial-nutrients-spray-health.ts#applyFertilizerToZones`.
- Evidence class: source-verified.

## Result

The deposit is local and untouched zones keep their soil, so there is no whole-field mean dilution at the deposit. But the function produces no burn outcome, and its output (`zoneSoils`) is not the raster pool the grid burn reads (`grid-tick.ts:738`). A 2x half-field pass can therefore raise one zone's stored soil nutrient without changing that zone's per-cell burn.
