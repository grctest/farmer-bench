# Stage 9 — Interaction with storage/handling and the enterprise it serves

Verdict: **Partially functional**. Grain reaches a graded inventory lot and storage capacity is gated on `store_grain`; the wet-holding/moisture chain starts at harvest, and `hire_contractor` is a real custom-combine fallback. The combine's own 420 bu tank → truck/bin unload is absent.

## Evidence matrix

| Claim | Status | Evidence class | Source symbol(s) | Gate |
|---|---|---|---|---|
| 420 bu per load; `unload_grain` moves bushels to truck or bin | **Not implemented** as a combine action | source-verified | `catalog/data/equipment.json:238`; no `unload_grain` tool; `tools/registry/storage.ts:1047` `store_grain` is a generic inventory action | Effective ✗ (CC9-002) |
| `storageCapacityAvailable` gates a full bin | Confirmed (for `store_grain`) | source-verified | `engine/storage-logistics.ts:229-234`; `tools/registry/storage.ts:711-717,1128-1156` | Effective |
| `loadGrainHandlingCatalog` resolves receiving profile | Resolves crop handling profiles, **not** a receiving asset by machine | source-verified | `catalog/grain-handling.ts:85-119`; consumed by drying/moisture helpers | Effective (narrower than advertised) |
| `safeStorageMoisture` and wet-holding clocks start at harvest | Confirmed | source-verified | `engine/drying.ts:68`; `engine/harvest.ts:441-444` (lot moisture); `tools/registry/storage.ts:945` | Effective |
| `hire_contractor` custom-combine fallback | Confirmed — real harvested lot via `applyCropWorkOrderCompletion` | source-verified | `tools/registry/machinery.ts:885-1427` (`:1236-1279`, op map `:1224-1235`) | Effective |
| Grain must not appear from a combine job that never ran | Confirmed for committed work orders; lot ID is `L-<order.id>` | source-verified | `engine/crop-completion.ts:1153`; `engine/harvest.ts:418-476` | Settled |

## Full trace

**Public tool / action + exact schema.** `store_grain` (`tools/registry/storage.ts:1047`) takes `lotId`, `structureId`; `hire_contractor` (`tools/registry/machinery.ts:885-1427`) takes `service='combine_harvest'`, `fieldId`, `acres`, optional `startDay`/`bookOnly`, `boundaryId`, `grade`, `rateCentsPerAcre`. No `unload_grain` action is registered.

**Registration / availability predicate.** `store_grain` comes from `storageToolEntries` (`tools/registry.ts:156`); `hire_contractor` is filtered by `externalLaborAllowed(state)` in `availableToolsForState` (`tools/registry.ts:510-512`). No combine-specific availability predicate exists.

**Handler → engine mutation.** `hire_contractor` immediate-use path runs `applyCropWorkOrderCompletion` with a synthetic `harvest_crop` order (`tools/registry/machinery.ts:1246-1279`) when the field stand is mature, so a real graded lot is minted; it also posts contractor + fuel ledger entries and applies wear to an available machine (`:1317-1368`). `store_grain` binds a lot to a structure subject to `storageCapacityAvailable` (`engine/storage-logistics.ts:229-234`).

**Scheduler / Night caller.** `grain-handling` profiles are loaded into the catalog bundle (`catalog/loader.ts:226`); wet-holding/storage clocks are consumed by drying tools (`engine/drying.ts`, `tools/registry/storage.ts:945,1290`). No Night tick moves grain from a combine tank, because no tank exists.

**Persisted state + invariants.** Lot `moisturePct`, `grade`, `testWeight`, `storageStructureId` are persisted (`engine/harvest.ts:460-475`; `engine/storage-logistics.ts:236-246`); bin-entry safety invariant at `engine/state/invariants-extra.ts` `assertHarvestLogisticsState`/bin seams.

**Observation / alert.** `get_machinery_status` contractor quotes (8 weeks) at `tools/registry/machinery.ts:206-233`; storage readouts at `tools/registry/storage.ts`; `get_contractor_market` at `machinery.ts:842-884`.

**Ledger / NAV settlement.** Contractor hire posts `contractor_expense`/`cash` and optional fuel (`tools/registry/machinery.ts:1317-1368`); stored grain stays in inventory and downstream sale settles cash/receivables. No phantom lot: `harvestToInventory` is only invoked by a completed order (`crop-completion.ts:1152`).

**Exact source symbols.** `tools/registry/machinery.ts:885-1427`; `tools/registry/storage.ts:711-717,945,1047,1128-1156`; `engine/storage-logistics.ts:229-246`; `catalog/grain-handling.ts:85-119`; `engine/drying.ts:68`; `engine/crop-completion.ts:1152-1166`.

**Evidence class.** `source-verified` throughout; catalog values `committed-artifact`.

## Gate assessment

Exposed ✓ · Reachable ✓ · Executed ✓ · Effective ✗ for the combine's own tank/unload (CC9-002) · Observable+recoverable ✓ for storage/contractor, ✗ for tank-full · Settled+durable ✓ · Repeatable ✓.
