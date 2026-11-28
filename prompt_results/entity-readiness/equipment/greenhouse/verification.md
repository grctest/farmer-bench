# Verification — greenhouse seam / protected structures (current-source re-run, 2026-11-28)

## Method
Direct reads of current `src/` and `lat.md/`. No `bun test`, full check chain, live provider or dispatcher probe. Claims labelled by evidence class.

| Check | Source symbol | Class | Result |
|---|---|---|---|
| Field seam, not structure asset | `state/field-state.ts:57`; `scenario.ts:83-132` | source-verified | PASS |
| One tool, correct domain, no shadow | `greenhouse.ts#greenhouseToolEntries:38`; `registry.ts:129,578,736` | source-verified | PASS (G2-04 doc) |
| Enable prerequisite / duplicate guard | `greenhouse-climate.ts#enableGreenhouseClimate:90-118` (`PREREQUISITE`, `ALREADY_CONTAINED`) | source-verified | PASS (G2-01) |
| Disposal seam | `greenhouse-climate.ts#disableGreenhouseClimate:124` (`clearProtectedStructureSeams`) | source-verified | PASS (**fixed**) |
| Night advance + settlement disease | `labor-system.ts:698`; `agronomy.ts:1174`; `greenhouse-climate.ts#greenhouseSettlementDiseaseFactor:246-269` | source-verified | PASS |
| Status disease readout | `registry/greenhouse.ts:206+` uses `greenhouseDiseaseFactorForDay:213` | source-verified | PASS (**partly fixed**, G2-02) |
| Scout / beneficials | `greenhouse-climate.ts:410,454`; `registry/greenhouse.ts:110-185` | source-verified | PASS |
| Storage gates / graded channels | `storage-logistics.ts:371`; `drying.ts:1000`; `market-channels.ts` | source-verified | PASS |
| Storm / flood structures | `infrastructure-assets.ts:751,1070`; `registry/infrastructure.ts:802` | source-verified | PASS |
| Repair / irrigation | `machinery-repair.ts:41,561`; `water-operations.ts#waterSystemStatus:201` | source-verified | PASS (G2-03 alias) |
| Invariants / ledger / scoring / observation | `tick.ts:80,103`; `ledger.ts:141`; `scoring.ts:968`; `observe.ts:2377`; `observe-views.ts:1931` | source-verified | PASS |

## Evidence classes
- **source-verified** — current `src/` during this audit.
- **committed-artifact** — catalog/reference JSON values, dated only.
- **historical** — prior finding IDs only.
- **runtime-probed** — none (probe not authorized).

## Explicit non-probes
No fixed-seed season run; no greenhouse profitability claim; no runtime second-cycle climate/disease/beneficial memory measurement; no reference/seed inference.

## Now-fixed items (verified against current source)
1. **Disease/IPM live** — `advanceGreenhouseNight` via `labor-system.ts:698`, settlement via `agronomy.ts:1174`, scout/beneficials via `registry/greenhouse.ts:110-185`.
2. **Status disease factor upgraded to weather-blended** — `registry/greenhouse.ts:206+` uses `greenhouseDiseaseFactorForDay` (no longer the bare curve).
3. **Disposal seam present** — `greenhouse-climate.ts:124` `disableGreenhouseClimate` clears the seam and structure together.

## Stale claims removed from active findings
"Dormant disease/IPM" resolved; "status publishes optimistic bare curve" narrowed to G2-02 (degree-hour term still diverges); `repairStructureToolEntries` present as documented slice.
