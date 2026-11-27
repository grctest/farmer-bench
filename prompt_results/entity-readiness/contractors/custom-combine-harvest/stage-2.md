# Stage 2 — What it actually does versus what it only records

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| Synthetic `WO-CONTRACTOR-HARVEST` reaches `applyCropWorkOrderCompletion` | `machinery.ts:2697-2726` | source-verified | Present |
| Only when `cropStand.stage === 'mature'` | `machinery.ts:2579-2593` (`CROP_NOT_MATURE`); `coop-system.ts:1059-1077` (Night defer) | source-verified | Present |
| Crew-days bound to a real harvest operation | `machinery.ts:2273,2474` (`max(1,ceil(acres/10))`), `2686-2696` (`kind:'harvest_crop'`, `contractorCombine:true`) | source-verified | Present |
| Non-mature stand refused rather than silently settled | `machinery.ts:2580-2592` | source-verified | Present |

## Trace
Immediate path: after the capacity check (`2475-2497`) and cash check (`2511-2520`), the handler guards maturity (`2579-2593`), resolves a header (`2605-2656`), builds `effectData` with `contractorCombine:true` and calls `applyCropWorkOrderCompletion` (`2719-2726`), which dispatches `harvest_crop` to `applyHarvestCompletion` (`crop-completion.ts:2728-2739`). `effectNote='harvested'` (`2728`). Booked path: `settleDueContractorBookings` defers while immature (`coop-system.ts:1060-1106`) and settles through `contractorBookingFieldEffect` → the same completion (`750-769`). Both paths charge `ratePerAcre × acres` once (`2510`, `1164-1168`).

Gap: if `context.catalog?.crops` is undefined the harvest branch is skipped entirely (`machinery.ts:2605-2606`) while a ledger charge still posts (`2942-2954`) and `effectNote` remains `'recorded'` — a paid no-harvest in a catalogless invocation (CH-02).

## Verdict
**Partially functional** — the real harvest loop is source-verified; a catalogless path can charge without applying the crop.
