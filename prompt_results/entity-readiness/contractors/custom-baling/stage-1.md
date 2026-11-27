# Stage 1 — Identity, service ID and discovery

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| Service `baling`, 1400¢ base, peak 24, spread 3, pool 30, op `bale_straw` | `contractor-capacity.ts:52,63,76,86,92`; `machinery.ts:2526` | source-verified | All present |
| Exposed once, full schema | `machinery.ts:2003-3051,3112-3119`; `tools/registry.ts:634-644,801-839` | source-verified | Present |
| 8-week quotes / `contractorSource` | `machinery.ts:715,1979`; `competitor-arena.ts:245-285` | source-verified | 9 weeks |
| Hidden when external labour off | `tools/registry.ts:726-728`; `dispatcher.ts:1016-1029` | source-verified | Present |

## Trace
`CONTRACTOR_SERVICES` includes `baling` (`machinery.ts:410`); `opMap.baling='bale_straw'` (`2526`). `contractorMarketView` is the single source for both market reads (`531-581`). `RECORDED_ONLY_CONTRACTOR_SERVICES` includes `baling` (`423-427`). Documented eight-week surface is nine (BA-01).

## Verdict
**Partially functional** — identity correct; quote count drift.
