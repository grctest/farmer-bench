# Stage 2 — Establishment

**Audit config (all rows below):** seed `1` (recorded, **not executed**), ruleset `realism_v1`, opening scenario `standard`, horizon 365 days / 1,460 ticks. Runtime behavior **not re-probed**.

**Stage verdict: Fully functional (source-verified technical support).** Seed/plug SKUs exist, both flower ids are transplant-compatible, catalog varieties and population bands resolve, a planting work order binds/queues, and completion creates a `CropStand` carrying a persisted `FlowerCuttingState` derived from the catalog cutting plan. The verdict is about the wired engine loop, not runtime success or profitability.

## Evidence matrix

| Claim | Public tool / action | Registration & availability | Handler / engine mutation | Scheduler / Night caller | Persisted state & invariant | Source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Flower seed and plugs orderable | `order_input` (product `seed-cut_flowers`, `plug-cut_flowers`, sunflower mirrors) | `inputsToolEntries`, domain `inputs`, phase `M/A/E` | creates next-morning delivery / input lot; caller product id validated against catalog | next-morning delivery through day advance | input order row | `catalog/data/products/seed.json:246-303`; `tools/registry/inputs.ts#...` | source-verified, committed-artifact |
| Catalog crop + varieties resolve | `plant_field` / `raise_transplants` | `CROP_IDS` union includes both ids; `CropIdSchema` literal union | `varietiesForCrop` reads catalog varieties (4 flower rows); `seedRateSeedsPerAcre` 45,000 seeds/ac for `cut_flowers` | — | stand references variety/seed lot | `catalog/schemas.ts#CROP_IDS` (44), `#CropIdSchema` (83); `engine/varieties.ts#varietiesForCrop` (190); `catalog/seed-populations.ts#seedRateSeedsPerAcre` (203) | source-verified, committed-artifact |
| Transplants compatible | `raise_transplants`, `plant_transplants` | `cropAnimalExpansionToolEntries` registers both; phase `M/A/E` | `TRANSPLANT_CROPS` has `cut_flowers` and `sunflower_flowers` profiles; cells→plants mapping | work order binding through planting order | batch state | `engine/transplants.ts#TRANSPLANT_CROPS` (18, 51, 59); `tools/registry/crop-animal-expansion.ts` | source-verified |
| Planting work order binds / queues | `plant_field` | registry planting entry; `REQUIRED_TOOL_ARGS.plant_field` admits field/crop/seed units | `createPlantingWorkOrder` binds machine/operator or queues with an activation path | `runScheduler` activates on capacity/weather | `state.workOrders` with `effectData` | `tools/registry-work-order-planting.ts#createPlantingWorkOrder`; `engine/scheduler/index.ts#runScheduler` | source-verified |
| Stand creation carries cut plan | (completion via scheduler) | `applyCropWorkOrderCompletion` called by completion path | for flower ids it splits annual yield by `expectedCutsPerYear` and writes `createFlowerCuttingState({expectedCutsPerYear, windows, yearIndex, day})`; rejects non-positive cuts / empty windows | scheduler completion → `assertStateInvariants` | `field.cropStand.flowerCutting` validated by invariant | `engine/crop-completion.ts:1109-1172`, `#createFlowerCuttingState` call (1158); `engine/flower-contract.ts#createFlowerCuttingState` (162); `engine/state/invariants.ts:1141-1174` | source-verified |
| Zoned planting mirrors cut plan | `define_management_zones`/zoned plant | crop-zones entries | `zoneValuationFor`/plant writes `flowerCutting` from `crop.cutting` and `cutsPerYear` | zoned scheduler fan-out | zone stand `flowerCutting` | `engine/crop-zones.ts:461-573` | source-verified |

## Complete trace

- **Exposed:** `order_input` is a single registered mutation; seed/plug product ids are catalog-committed (`seed.json`). `plant_field`, `raise_transplants` and `plant_transplants` each have exactly one registry entry (`registry.ts#orderedTools` includes `inputsToolEntries`, `foundationFieldWork`, `cropAnimalExpansionToolEntries`). No `manage_flower` tool exists or is advertised — the persona does not need one.
- **Reachable:** `CROP_IDS` (schemas.ts:44) includes `cut_flowers` and `sunflower_flowers`; `CropIdSchema` derives its literal union from the same tuple, so a catalog-valid crop id passes the `plant_field` schema. `varietiesForCrop` (varieties.ts:190) returns the four committed flower varieties; `seed-populations.ts#seedRateSeedsPerAcre` returns 45,000 seeds/ac. `TRANSPLANT_CROPS` (transplants.ts:18, entries at 51/59) makes both flowers transplant-compatible (HI-04 resolved). `order_input` creates a next-morning delivery, not instant inventory.
- **Executed:** `createPlantingWorkOrder` binds qualified machine/operator or queues with an actionable activation path; `invokeTool` → handler → `scheduler` completion calls `applyCropWorkOrderCompletion`, which for a flower crop writes the cutting plan into the stand (`crop-completion.ts:1158`). `createFlowerCuttingState` itself rejects `expectedCutsPerYear < 1` or empty window lists (`flower-contract.ts:168-175`), so a stand cannot be planted without a valid plan.
- **Effective:** the stand's `flowerCutting` carries `expectedCutsPerYear`, `windows`, `cutsThisYear: 0`, `cycleStartYearIndex/Day` — the single authority shared by whole-field and zoned harvest (`flowers.md#Repeat-cut lifecycle`; source verified at `crop-completion.ts:1158`, `crop-zones.ts:541`).
- **Observable/recoverable:** refusal codes are specific (`UNKNOWN_ID`, `VALIDATION_ERROR`, prerequisite/queue reasons); the enabling tool for a missing seed lot is `order_input`/`relicense_seed` (work-order planting seam).
- **Settled/durable:** `state.workOrders` persists the binding; `assertStateInvariants` (invariants.ts:1141-1174) rejects a flower stand without a cut ledger or with an invalid ledger (window shape, cut count bounds, cycle year/day bounds).
- **Repeatable:** `raise_transplants` + `plant_transplants` consume the batch once; a second planting cycle is the same tool path with a new batch/order id.

## Notes / non-findings

- Per-cut flower labour, cut gloves, cooler nights and packing are intentionally not a separate labour model; `flowerEnterpriseBudget` reads the persisted cut-labour postings and cooler ledger cost (`lat.md/machinery-labor.md:49`, verified at `engine/labor.ts#postFlowerCutLabour` 253 and `engine/labor-system.ts#createLaborSystem`). Not a gap.
- `buy_ppe` (`tools/registry/compliance.ts:966`) supplies `cut_gloves`, satisfying `flowerCutPPEStocked` (`labour-compliance.ts:223`) — reachable, not a hidden prerequisite.

## Fix pointer

None — no establishment finding in this pass.
