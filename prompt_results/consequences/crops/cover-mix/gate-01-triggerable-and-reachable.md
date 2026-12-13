# Gate 1 — Triggerable and reachable (cover mix)

Verdict: **Pass with gaps** (source-verified; runtime not re-probed).

| Trace element | Evidence |
|---|---|
| Public tool/action + schema | `plant_intercrop` (`fieldId`, `companionId`), `graze_cover_crop` (`fieldId`, `herdId`, `days` 1–30), `terminate_intercrop` (`fieldId`), `get_intercrop_status`; whole-field `terminate_cover` / `terminate_crop` work orders. |
| Registration/availability predicate | `intercroppingToolEntries` (order 151–154) in `src/farmbench/tools/registry/intercropping.ts`; `graze_cover_crop.available = state.livestock.length > 0`. |
| Handler | `plantIntercrop`, `grazeCoverCrop`, `terminateIntercrop` in `src/farmbench/engine/intercropping.ts:162`, `:255`, `:432`; whole-field `applyCoverTermination` in `src/farmbench/engine/crop-operations.ts:1439`; harvest-order cover branch `src/farmbench/engine/crop-completion-harvest.ts:379`. |
| Engine mutation | Intercrop record + `forageKgHa` (plant); forage/soil N/feed reserve + grazing record (graze); soil N + residue + `terminatedYearIndex` (terminate). |
| Scheduler/Night caller | `applyFieldOperationCompletion` → `applyCoverTermination` for `terminate_cover` orders (`src/farmbench/engine/crop-operations.ts:1591-1620`). |
| Persisted state | `field.intercrop`, `field.forageKgHa`, `field.coverGrazingPaddock`, `field.coverGrazingHistory`, `field.soil`, `field.residueKgHa`, `field.weedSeedbank`, `field.fieldHistory`, `field.serviceCreditPostedYearIndex`. |
| Observation/alert | `intercropAlerts` (`intercropping.ts:515`), `get_intercrop_status` (read-only). |
| Recovery action | `terminate_intercrop`, `graze_cover_crop`, re-`plant_intercrop` after termination. |
| Buyer/disposal gate | `harvestToInventory` refuses `cover_crop` handling class / null base price (`src/farmbench/engine/harvest.ts:813`). |
| Ledger/NAV settlement | Seed cost `pay(...,'seed')`; grazing labour cost; service credit `other_income` in `applyCoverTermination`. |
| Exact source symbol | `INTERCROP_PROFILES.cover_mix`, `plantIntercrop`, `grazeCoverCrop`, `terminateIntercrop`, `applyCoverTermination`. |
| Evidence class | source-verified. |

Every omission in scope is reachable through a public action: seeding is reachable via `plant_intercrop` (no window gate), no termination is reachable by simply not calling, late termination is reachable because no deadline exists, premature grazing is reachable via `graze_cover_crop`, and an attempted sale is reachable via the harvest/lot path. Profile strings alone were not counted: each path was traced to its handler.
