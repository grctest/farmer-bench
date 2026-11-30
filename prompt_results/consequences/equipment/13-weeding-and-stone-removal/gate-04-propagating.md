# Gate 04 — Propagating

Real callers carry escape, stone load and wear to later implements, harvesters, fields, lots, buyers and shared capacity.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Timing to ops | Crop-ops consumes timing | src/farmbench/engine/crop-operations.ts#weedPassTimingOutcome |
| Seedbank to ops | Crop-ops consumes seedbank writer | src/farmbench/engine/crop-operations.ts#mechanicalSeedbankAfter |
| Rotation pressure | Per-field history pressure | src/farmbench/engine/crop-quality.ts#rotationWeedPressure |
| Harvest grading | Stone dockage at harvest | src/farmbench/engine/soil-grading.ts#stoneBruiseDockagePct |
| Sensitivity | Crop-specific sensitivity | src/farmbench/engine/soil-grading.ts#stoneDockageSensitivityForCrop |
| Fouling wear | Fouling uplifts wear/fuel | src/farmbench/tools/registry/machinery-logistics.ts#implementFoulingPct |
| Spill settle | Night spill settlement | src/farmbench/engine/machinery-system.ts#settleMachineSpills |
| Tillage settle | Tillage policy settlement | src/farmbench/engine/tillage-policy.ts#tillagePolicySettlement |
| Work completion | Order completion writer | src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion |
| MISSING — cross-field carrier | No shared-equipment/adjacency weed carrier traced | MISSING — cross-field caller |

Verdict: Partially functional — in-field and harvest propagation is live; cross-field spread is helper-only (F-13-11).

Evidence class: source-verified
