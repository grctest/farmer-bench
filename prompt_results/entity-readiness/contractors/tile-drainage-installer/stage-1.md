# Stage 1 — Identity, service ID and discovery

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| Service `tiling`, label, 12000¢ base, peak 38, spread 3, pool 12, op `till` | `contractor-capacity.ts:51,64,77,86,93`; `machinery.ts:2525` | source-verified | Constants present, see stage 5 for pricing |
| Exposed once, full schema | `machinery.ts:2003-3051,3112-3119`; `tools/registry.ts:634-644,801-839` | source-verified | Present |
| 8-week quotes / `contractorSource` | `machinery.ts:715,1979`; `competitor-arena.ts:245-285` | source-verified | 9 weeks |
| Hidden when external labour off | `tools/registry.ts:726-728`; `dispatcher.ts:1016-1029` | source-verified | Present |

## Trace
`CONTRACTOR_SERVICES` includes `tiling` (`machinery.ts:409`); `opMap.tiling='till'` (`2525`), but the tiling branch is checked before the generic `till` branch (`2865` vs `2878`). `BASE_RATE_CENTS.tiling = 12000` and `PEAK_WEEK.tiling = 38` exist in the capacity model (`contractor-capacity.ts:64,77`) but the pricing authority is overridden for tiling (`machinery.ts:479-481`, stage 5). Preconditions at hire: field not already tiled and soil temperature > 0 (`machinery.ts:2137-2152`), so a frozen/already-tiled field cannot consume capacity.

## Verdict
**Partially functional** — identity correct; advertised rate constants are dead (TD-01).
