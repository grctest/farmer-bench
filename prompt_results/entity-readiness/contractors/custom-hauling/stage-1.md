# Stage 1 — Identity, service ID and discovery

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| Service `hauling`, 700¢ base, peak 31, spread 3, pool 60, op `haul` | `contractor-capacity.ts:51,60-70,73-83,86,89-99`; `machinery.ts:2524,2527` | source-verified | All present |
| Exposed once, full schema | `machinery.ts:2003-3051,3112-3119`; `tools/registry.ts:634-644,801-839` | source-verified | Present |
| Quotes + `contractorSource` | `machinery.ts:715,1979`; `competitor-arena.ts:245-285` | source-verified | 9 weeks; source discriminator present |
| Not aliased to elevator `scheduleHaul`; hidden when external labour off | `machinery.ts:2014-2015,2551-2561`; `tools/registry.ts:726-728`; `dispatcher.ts:1016-1029` | source-verified | Distinct service id; gate present |

## Trace
`CONTRACTOR_SERVICES` includes `hauling` (`machinery.ts:408`); `opMap.hauling='haul'` (`2524`), `contractorHaul = service==='hauling'||'trucking'` (`2533`). The market view is shared with `get_machinery_status` (`531-581`). A hauling hire without `lotId` is refused with `ENABLING_TOOL_REQUIRED` naming `schedule_delivery` (`2551-2561`), keeping it distinct from the elevator delivery tool while disclosing the real path. Documented eight-week surface is nine (HL-01).

## Verdict
**Partially functional** — identity/exposure correct; quote count drift.
