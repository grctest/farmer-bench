# Gate 7 — Recoverable at real cost

Paid recovery actions (irrigation, N, hive, reseed, re-cut, re-hold, cooler build/repair, accepted cull) must be reachable, bounded, charged once and never restore full grade for free.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `create_harvest_work_order`, `manage_storage action=hold_flowers`, `build_structure action=flower_cooler`, `repair_structure`, `settle_florist_demand`. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry/structures.ts` |
| Registration/availability predicate | Re-cut only with an open window and `flowerHarvestReady`; re-hold only with a serviceable cooler. | `src/farmbench/engine/flower-contract.ts#flowerHarvestReady`, `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate` |
| Handler | `applyFlowerHarvestCompletion`, `holdFlowers`, `buildFlowerCoolerStructure`. | `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`, `src/farmbench/tools/registry/storage.ts#holdFlowers`, `src/farmbench/engine/infrastructure-assets.ts#buildFlowerCoolerStructure` |
| Engine mutation | A new cut mints a fresh state-derived snapshot; re-hold re-stamps setpoints from the cooler; cooler build adds a NAV structure. | `src/farmbench/engine/flower-quality.ts#evaluateFlowerQuality`, `src/farmbench/engine/infrastructure-assets.ts:488` |
| Scheduler/Night caller | Cut labour charged once per crop-year-cut key; Night posts cooler energy/handling. | `src/farmbench/engine/labor.ts#postFlowerCutLabour`, `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerOperatingCostCents` |
| Persisted state | `cutsThisYear`, new lot ids, `structures` cooler, `flowerDemand.settlements`. | `src/farmbench/engine/flower-contract.ts#FlowerCuttingState`, `src/farmbench/engine/state/storage-state.ts` |
| Observation/alert | `flowerEnterpriseBudget` exposes labour and cooler cost so recovery cost is visible before commitment. | `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget` |
| Recovery action | Accepted cull is the terminal outlet; cull lots cannot be regraded upward by a caller. | `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand:247` |
| Buyer/disposal gate | Cull lots excluded from florist cash; `flower_cull` channel accepts cull only. | `src/farmbench/lat.md/flowers.md` (canonical channel map), `src/farmbench/tools/registry/market-channels.ts` |
| Ledger/NAV settlement | Cooler build posts structures/cash once and rejects duplicate ids (`RangeError`), so recovery cannot double-charge. | `src/farmbench/engine/infrastructure-assets.ts#buildFlowerCoolerStructure:449` |

Recovery is costly and bounded: `FLOWER_COOLER_BUILD_SPEC.costCents = 400_000` with `ownerHours: 24` and a 2,400-bunch capacity (`src/farmbench/engine/infrastructure-assets.ts:265`); nightly energy/handling are posted through `flowerCoolerOperatingCostCents`. A re-cut does not restore lost prior cuts because `cutsThisYear` is already incremented and a fresh snapshot is derived from current stand quality.

**Partial — frozen vase life cannot be repaired on an existing lot:** `src/farmbench/engine/flower-quality.ts#advanceFlowerQuality` outputs a lower `remainingVaseLifeDays`; `holdFlowers` only rewrites setpoints and `storageStructureId`, never vase life or grade. Recovery for a decayed lot is acceptance as cull, not restoration; that is correct, but no paid regrade/re-cool path restores value (the prompt's P3 "regrade held lots" is not implemented). See F-CF-08.

**MISSING — frost recovery:** no frost-injury state means no paid frost-recovery action can be reached; see F-CF-05.

Verdict: Partially functional. Evidence class: source-verified.
