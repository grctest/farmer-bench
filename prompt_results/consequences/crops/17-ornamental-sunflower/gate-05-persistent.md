# Gate 05 — Persistent (ornamental sunflower)

Cut counters, rotation history, failed stands, cull grades, demand settlements, and cooler stamps survive their documented ticks, phases, and the crop-year boundary.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Cut counter increments per cut and caps at three; fourth cut rejected | `src/farmbench/engine/flower-contract.ts#createFlowerCuttingState`; `src/farmbench/engine/crop-zones.ts#flowerCutCycleForYear` (`expectedCutsPerYear: 3`) |
| Registration/availability | State invariants pin counter bounds (`cutsThisYear <= expectedCutsPerYear`) | `src/farmbench/engine/state/invariants.ts` (flower-cutting bounds) |
| Handler | Final cut writes whole-field history once per crop year | `lat.md/flowers.md` repeat-cut lifecycle; `src/farmbench/engine/crop-completion.ts` final-cut path |
| Engine mutation | Rotation history persists on the field across years | `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure` reads field history |
| Scheduler/Night caller | Decayed grade persists on the lot; Night never restores it | `src/farmbench/engine/flower-quality.ts#persistedFlowerSaleGrade`; `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` |
| Persisted state | Cull stays cull through every buyer (no relabel path) | `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` (`QUALITY_REFUSED` for cull-only inventory) |
| Observation/alert | Demand settlements accumulate per crop/year and cap headroom | `src/farmbench/engine/flower-enterprise.ts#flowerDemandHeadroom`; `src/farmbench/engine/flower-enterprise.ts#flowerDemandRolloverSnapshot` |
| Recovery action | Cooler stamps (setpoints + owning structure) persist on held lots | `src/farmbench/tools/registry/storage.ts#holdFlowers`; `src/farmbench/engine/flower-enterprise.ts` failed-holding read |
| Buyer/disposal gate | Leftover partial-take inventory is rewritten to cull and persists | `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` (leftover → `cull` with decayed storage quality) |
| Ledger/NAV settlement | Ledger lines and NAV survive snapshots, replay, and rollover by construction | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Pass

Evidence class: source-verified; year-boundary replay not runtime-probed (see verification.md).
