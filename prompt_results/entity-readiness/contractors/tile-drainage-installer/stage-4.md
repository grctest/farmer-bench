# Stage 4 — Booking, lead time and capacity

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| 9-week scan, unknown field / wrong phase / integer acres | `machinery.ts:2275-2307,2089-2095,2153-2173` | source-verified | Present |
| `crewDays=max(1,ceil(acres/10))`; whole-field acres | `machinery.ts:2176,2273,2474` | source-verified | Present |
| Higher offer cannot create scarce crew-days | `contractor-capacity.ts:344-380`; `machinery.ts:2363-2373` | source-verified | Present |
| Booking persists week/field/acres/service/locked cost for real completion | `machinery.ts:2404-2442` | source-verified | Present |

## Trace
The future booking writes `amountCents = ratePerAcre*field.acres`, `quantity=crewDays`, `effectKind:'field_effect'` (`machinery.ts:2404-2417`). For tiling, `offeredRateCents` is forced to the fixed `tileInstallationCostCents(1, DEFAULT_TILE_SYSTEM)` (`2310-2314`) and `quotedRatePerAcre` likewise (`2340-2343`), so a caller offer is ignored on this service by construction. Night settlement applies the tile effect only after cash and window checks (`coop-system.ts:964-994,1153-1157`). A too-early or too-late booking is resolved by the written `endDay` window (`936-963`) rather than a trafficability gate (TD-03).

## Verdict
**Partially functional** — booking persistence real; pricing authority diverges (TD-01).
