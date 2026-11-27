# Stage 3 — Crop scope and the no-combine-fallback rule (`flower_cutter`)

**Stage verdict: Functional at activation (source-verified); schedulability gap (FC-01).**

## Full trace

| Gate | Evidence |
|---|---|
| Tools | `start_work_order` (harvest operation), `configure_machine`, `activate_work_order`. |
| Schema | `start_work_order` closed schema admits `fieldId`, `cropId`, `headerId`, `machineId`, `attachmentId`, `hours`; no `cut_flowers` operation value is published in `WORK_ORDER_OPERATIONS`. |
| Availability | `WORK_ORDER_OPERATIONS` (`scheduler/work-orders.ts:16-45`) omits `cut_flowers`/`cut_stems`; `SPECIALTY_FOR_OPERATION` (`scheduler/index.ts:234-254`) has no flower entry. **FC-01.** |
| Handler | At completion a `harvest` order on a flower stand goes through `applyCropWorkOrderCompletion`'s flower branch (`crop-completion.ts:994,1042,1416,1482`). |
| Engine | `machineCapabilityVerdict` enforces crop scope at activation: for a flower crop, a configured grain/corn header is refused even under `headerMismatch` (`machine-capability.ts:652-676`), and a *bound flower-scoped cutter* is required (`:677-694`). `flowerHarvestHeaderAllowed` (`application-constraints.ts:1300-1306`) requires the header's scope to include the flower crop. Bare combines have empty `crop_scope` and are refused by the generic scope gate (`:404-429`). |
| Scheduler/Night | Dispatch re-validates the verdict for active orders (`scheduler/index.ts:894-903`); no fallback completion path for combines found. |
| State/invariants | Work orders bind one machine/operator (`invariants.ts:709-712`). |
| Observation/alert | Refusal returns `IMPLEMENT_INCOMPATIBLE` with `enablingTool: configure_machine`. |
| Ledger/NAV | None at activation. |
| Symbols | `machine-capability.ts#machineCapabilityVerdict`; `application-constraints.ts#flowerHarvestHeaderAllowed`; `flower-contract.ts#isFlowerCropId`; `scheduler/work-orders.ts#WORK_ORDER_OPERATIONS`; `scheduler/index.ts#SPECIALTY_FOR_OPERATION`. |

## Evidence matrix

| Claim | Evidence class | Result |
|---|---|---|
| Exact scope enforced at activation | source-verified | Flower branch requires a bound implement whose scope includes the crop (`machine-capability.ts:677-694`). |
| Corn/soybean/potato/oilseed sunflower harvest refused | source-verified | They are not flower crops, so the flower branch is skipped; scope gate still requires a scoped implement for `harvest` (`:404-429`). |
| Grain combine/corn header/generic mower refused for flower cut | source-verified | `flowerHarvestHeaderAllowed` + explicit `flowerCutterBound` gate; `forage_cutter` scope is `alfalfa/cover_mix`, so it cannot bind a flower cut. |
| `WORK_ORDER_OPERATIONS` admits flower-cut op and `SPECIALTY_FOR_OPERATION` maps it | **source-verified absence** | Both tables lack `cut_flowers` — FC-01 (High). |

**Findings:** FC-01. **Regressions:** positive — a flower order bound to the cutter activates; negative — same order bound to a combine/corn header is refused even with `headerMismatch: true`, with no grade/bunch mutation.
