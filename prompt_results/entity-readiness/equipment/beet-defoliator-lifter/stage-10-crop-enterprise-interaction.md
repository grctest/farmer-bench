# Stage 10 — Interaction with the crop and enterprise served

**Stage verdict:** Partially functional (`BDL-002`, `BDL-003`, `BDL-007`). All claims `source-verified`; runtime **not re-probed**. Persona: seed `3`, `standard`, opening day 1, 365-day horizon.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `sugarBeetQuality` grades 11–21% sugar / 4–20% tare from persisted stand/soil/delay | `engine/crop-quality.ts#sugarBeetQuality:140-175` (bands at `:150-162`); called by `#harvestQualityOverlay:411-437` | `source-verified` | Effective | Pass |
| Overlay consumed at harvest settlement | `engine/crop-completion.ts#applyHarvestCompletion:905-912` (quality overlay), `:950-955` (contract factor), `:913-919` (stone dockage) | `source-verified` | Executed | Pass |
| `applyCropWorkOrderCompletion` / `applyFieldOperationCompletion` book lift and defoliation | `engine/crop-completion.ts#applyCropWorkOrderCompletion:1397-1498`; `engine/crop-operations.ts#applyFieldOperationCompletion:1000`; scheduler calls at `engine/scheduler/index.ts:1623,1674` | `source-verified` | Executed | Pass |
| 10–30 day clamp hold + frost protection change quality over nights | `engine/agronomy.ts:1363-1366` → `engine/crop-quality.ts#advanceStoredCropQuality:465-511` (no frost/protection input, no clamp seam) | `source-verified` | Effective | **Fail — `BDL-003` (High)** |
| Co-op contract gate enforced before lifting **and** settlement | `engine/timing-curves.ts#CONTRACT_GATED_CROPS:798-802`, `#contractSettlementMode:813-819`, `#CONTRACT_FALLBACK_FACTOR:822` (0.8 spot/feed fallback, explicitly no hard gate); `crop-completion.ts:950-955` | `source-verified` | Effective | **Fail — `BDL-002` (High)** |
| Lifting outside scope or without a contract is consequential or explicitly refused | Wrong crop scope passes the bound-machine gate (`BDL-001`); no contract only costs 20% (`CONTRACT_FALLBACK_FACTOR`) | `source-verified` | Effective | Partial |
| `buildObservation` reports sugar, tare, clamp days, frost risk and next enabling tool | `engine/observe.ts#buildObservation`; `observe-views.ts` has frostActive/field trafficability but no sugar/tare/curingDays; `store_root_crop` echoes quality once | `source-verified` | Observable | **Fail — `BDL-007` (Medium)** |

## Full end-to-end trace

- **Public tool / exact schema:** `harvest_field` (action `harvest`, phase M/A/E; schema carries `cropId` via field, `headerId`, `frostOverride`, `trafficOverride`); `store_root_crop` (action `store_root_crop`, schema `lotId`, `structureId`, result echoes `curingDays`, `storability`, `storageTemperatureC`, `deliverySlots`); co-op contract tools in `tools/registry/community.ts` (`deliver_to_coop`) and specialty/marketing contract tools.
- **Registration / availability predicate:** `fieldWorkToolEntries`, `storageToolEntries`, `communityToolEntries` single registrations; no sugar-beet-specific availability predicate; co-op contract tool is always visible.
- **Handler:** harvest order creation → activation → scheduler progress → `applyCropWorkOrderCompletion` → `applyHarvestCompletion`, which calls `harvestQualityOverlay` and `contractSettlementMode`; `store_root_crop` accepts the resulting graded root lot.
- **Engine mutation:** field `cropStand` cleared, graded inventory lot minted with `valueCents`, `grade`, `storageQuality` (sugar/tare fractions, `curingDays`, `storability`); clamp lot decays per night; contract factor multiplies settlement value.
- **Scheduler / Night caller:** `runScheduler` calls completion handlers at `:1623,1674`; `createAgronomySystem` night pass ages stored lots (`agronomy.ts:1363-1366`).
- **Persisted state + invariants:** `InventoryLotState.storageQuality` persists sugar/tare/storability/dates; contract state lives in `marketing`/`specialty` seams; `assertStateInvariants` bounds lot quantities as safe integers; `curingDays` is a catalog-derived 10–30 integer.
- **Observation / alert:** `buildObservation` exposes field frost and machinery alerts, but not the lot-quality fields; `deliverySlots` returned once by `store_root_crop`; `FSA_SPOT_CHECK` style notices are unrelated.
- **Ledger / NAV settlement:** harvest settlement books crop sales from the graded lot value × contract factor; stored lot decay reduces `quantity`/`valueCents` at night and NAV reads the remainder; no second condition factor in sale.
- **Callers / rollback / duplicates / units:** `FROST_RISK`, `NO_ROOT_QUALITY`, `CAPACITY_EXCEEDED` non-destructive; sugar/tare bands clamped in `sugarBeetQuality`; no caller-supplied grade. Source-only.

## Finding references

- `BDL-002` — co-op-contract-only gate not enforced (High).
- `BDL-003` — clamp hold/frost protection absent (High).
- `BDL-007` — sugar/tare/clamp-day observability (Medium).
- `BDL-001` — wrong-crop binding (High, stage 3).
