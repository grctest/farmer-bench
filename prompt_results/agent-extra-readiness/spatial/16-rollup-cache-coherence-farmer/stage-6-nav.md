# Stage 6 - NAV

Does field quality reach scoring so the quality change is visible in NAV, not only in `data`?

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | NAV / `navCents` |
| Registration/availability | scoring path |
| Handler | `zoneCropValues` reads `state.gridQuality` |
| Engine mutation | valuation of zone stands scaled by quality |
| Scheduler/Night caller | scoring after Night |
| Persisted state/invariants | `gridQuality` in canonical state |
| Observation/alert | `navCents` in every envelope |
| Ledger/NAV | yes |
| Source symbol | `src/farmbench/engine/realism/zone-nav.ts#zoneCropValues` (lines 38, 54-68); `crop-completion.ts:1415`; `crop-completion-harvest.ts:426` |
| Evidence class | source-verified |

## Trace

`zoneCropValues` reads `state.gridQuality?.fields[field.id]`, uses `qDayByZone[zone.id]` (falling back to `qDay`) as a clamp factor on each zone stand's valuation, and returns growing/perennial cents (`zone-nav.ts:38-74`). Harvest paths multiply stand outcomes by `gridQualityFactorFor` (`crop-completion.ts:1415`, `crop-completion-harvest.ts:426`). Because NAV reads canonical `gridQuality` directly - not the rollup memo - a quality change reaches NAV and a stale cache cannot mask it.

Result: **functional**.
