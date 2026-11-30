# Gate 05 — Persistent (ornamental sunflower cut stems (`sunflower_flowers`))

Gate 5 passes only when cut counter, rotation history, failed stand, cull grade, demand settlements, and cooler stamps survive their documented ticks, phases, and year boundary.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Year boundary and replay must preserve counters, grades, and settlements | src/farmbench/engine/crop-zones.ts#flowerCutCycleForYear |
| Registration/availability predicate | Persistence is engine-owned, not tool-gated | src/farmbench/engine/state/types.ts |
| Handler | MISSING — no verified dedicated rollover handler for flower cut counters in the traced callers; persistence inferred from stand and demand state | MISSING — rollover caller for `flowerCutting.cutsThisYear` |
| Engine mutation | Cut counter, rotation history, cull grade, demand settlements, cooler stamps | src/farmbench/engine/crop-zones.ts#createFlowerCuttingState; src/farmbench/engine/flower-enterprise.ts#settleFloristDemand |
| Scheduler/Night caller | Nightly decay persists lot state across ticks | src/farmbench/engine/flower-quality.ts#advanceFlowerQuality |
| Persisted state | Cut counter, failed stand, cull lots, demand settlement keys, cooler state | src/farmbench/engine/flower-quality.ts#flowerLotGrade |
| Observation/alert | Post-rollover status must still show prior-year settlements and counters | src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseObservation |
| Recovery action | No rollover reset credit; recovery stays in the new season | src/farmbench/tools/registry/storage.ts#holdFlowers |
| Buyer/disposal gate | One settlement per crop, year, and day blocks double sale across rollover | src/farmbench/engine/flower-enterprise.ts#settleFloristDemand |
| Ledger/NAV settlement | Ledger and NAV survive snapshots and replay | src/farmbench/engine/scoring.ts#computeNav; src/farmbench/engine/scoring.ts#scoreFarmRun |

Verdict: Partially functional

Evidence class: source-verified
