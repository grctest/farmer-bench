# Stage 1 — Identity, service ID and discovery

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| Service `spraying`, label, 900¢ base, peak 16, spread 3, pool 40, op `spray` | `contractor-capacity.ts:49,60-70,73-83,86,89-99`; `machinery.ts:2523` | source-verified | All present |
| Exposed once, full schema, provider-visible | `machinery.ts:2003-3051,3112-3119`; `tools/registry.ts:634-644,736-738,801-839` | source-verified | Present |
| 8-week quotes / `contractorSource` | `machinery.ts:715,1979`; `competitor-arena.ts#competitorArenaSummary:245-285` | source-verified | 9 weeks, source discriminator present |
| Hidden when external labour disallowed | `tools/registry.ts:726-728; dispatcher.ts:1016-1029` | source-verified | Present |

## Trace
`CONTRACTOR_SERVICES` includes `spraying` (`machinery.ts:407`); `opMap.spraying='spray'` (`2523`). `contractorMarketView(state, seed, 9)` (`531-581`) is the single market view used by both read tools, publishing `quotedRateCents`, `availableCrewDays`, `remainingCapacityPct` and `index`. `get_shared_market` spreads `competitorArenaSummary`, so `contractorSource` is `npc_arena` when the arena exists (`competitor-arena.ts:262-263`). The documented eight-week surface is actually nine (SP-01).

## Verdict
**Partially functional** — identity/exposure correct; quote count drift.
