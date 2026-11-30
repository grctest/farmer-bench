# Gate 6 — Observable and actionable (planters/seeding)

Planting deadlines, frost, input, stand, calibration, service, fuel, breakdown and wet-soil conditions disclose cause, severity, ids, deadlines and enabling tools before loss.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `get_machinery_status`, field/work-order observations, `get_upkeep`-family status | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (committed-artifact tool surface) |
| Registration/availability predicate | Window/frost/stand gates evaluated pre-commitment via planning helpers | `src/farmbench/tools/work-order-planning.ts#plantingWindowsForCrop`, `#plantingWindowDeadlines`, `#plantingFrostStandFails`, `#outsideCatalogWindowWarning` |
| Handler | Soil-temp gate (`calibratedPlantingSoilTempGate`) and frost stand-fail checks fire before seed is consumed | `src/farmbench/engine/timing-curves.ts#calibratedPlantingSoilTempGate` |
| Engine mutation | Emergence/crusting losses surface through stand counts, not hidden modifiers | `src/farmbench/engine/timing-curves.ts#crustingEmergenceLossFraction`, `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Scheduler/Night caller | Breakdown pause names order, both gated units, downtime and recovery tool | `src/farmbench/engine/machinery.ts#rollBreakdown` |
| Persisted state | `calibrationKindsForMachine` scopes the due routine per planter, so alerts name `planter` vs tractor `tyres` exactly | `src/farmbench/tools/registry/machinery-logistics.ts#calibrationKindsForMachine`, `#calibrateToolEntry` |
| Observation/alert | Alerts carry severity, affected field/asset, deadline and enabling tool; `enablingTool` names resolve to real tools | `src/farmbench/engine/observe-alerts.ts` |
| Recovery action | Recalibration, cleaning-adjacent service, repair, reseed/replant and custom planting are all named as enabling actions | `src/farmbench/engine/timing-curves.ts#replantTriggered` |
| Buyer/disposal gate | Pre-sale quotes and lot-grade previews expose the discount before commitment | `src/farmbench/engine/machinery.ts#machineSaleQuoteCents` |
| Ledger/NAV settlement | Replant economics (second full seed/cash/labour cost) visible via planning + shop quotes before posting | `src/farmbench/engine/shop.ts#orderParts` |

MISSING — no alerts for seed contamination, meter fouling, spills or fire, because no
such state exists (gaps F-P1..F-P3); poor emergence from those causes is therefore
unwarnable.

Verdict: **Fully functional** (for all implemented mechanics)

Evidence class: source-verified
