# Stage 1 — Identity, service ID and discovery

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| Service `trucking`, 900¢ base, peak 31, spread 3, pool 50, op `haul` | `contractor-capacity.ts:53,65,78,86,95`; `machinery.ts:2527` | source-verified | All present |
| Exposed once, full schema, distinct from `hauling` | `machinery.ts:2003-3051,3112-3119`; `tools/registry.ts:634-644,801-839` | source-verified | Present |
| 8-week quotes / `contractorSource` | `machinery.ts:715,1979`; `competitor-arena.ts:245-285` | source-verified | 9 weeks |
| Hidden when external labour off | `tools/registry.ts:726-728`; `dispatcher.ts:1016-1029` | source-verified | Present |

## Trace
`CONTRACTOR_SERVICES` includes `trucking` (`machinery.ts:411`); `opMap.trucking='haul'` (`2527`), `contractorHaul` covers both `hauling` and `trucking` (`2533`). Both read tools share `contractorMarketView` (`531-581`). A hire without `lotId` is refused with `ENABLING_TOOL_REQUIRED` naming `schedule_delivery` (`2551-2561`), keeping the service distinct from elevator delivery. `trucking` and `hauling` share the rate base (900 vs 700) and peak (31) but have different pools (50 vs 60) and distinct service ids in bookings. Documented eight-week surface is nine (TR-01).

## Verdict
**Partially functional** — identity/exposure correct; quote count drift.
