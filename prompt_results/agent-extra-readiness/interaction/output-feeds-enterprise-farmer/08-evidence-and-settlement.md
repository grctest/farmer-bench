# Stage 8 — Evidence and settlement

Persona step: decide whether cross-enterprise output flow is live, observable and settled.

## Runtime probe method (label: runtime-probed)

Node 26 `--experimental-strip-types` with a `globalThis.Bun` shim for catalog JSON I/O and an `bun:sqlite` loader alias to a non-invoked stub; no Bun binary, provider or persistence calls. Seed fixed at `1`.

Observed:
- `createRun({seed:'1'})` opening state has fields/machine/herd/inventory; `get_inventory` → `OK` with positive-quantity lots (`L-001 diesel 1000L`, `L-002 layer-ration 2000`, `L-003 straw-bedding 1000`).
- `get_observation` → `storage.active:true` with structures, capacities, condition, risk summary and `enablingTool:'store_grain'`.
- `process_value_added_batch({lineId:'VAL-LINE-NOPE', lotId:'L-001'})` → `UNKNOWN_ID` (tool routed, handler reached, state unchanged).
- No installed processing line or postharvest line exists at seed 1, so successful mint/consume/settle sequences were **not** runtime-probed; claims about those paths are source-verified via `tools/registry/value-added-processing.ts:54` → `engine/value-added-processing.ts#processValueAddedBatch`, `tools/registry/crop-animal-expansion.ts:106` → `engine/postharvest.ts#processHarvestLot`, `tools/registry/diversification.ts:456/179` → `engine/diversified-enterprises.ts#applyDigestate/convertFieldToEnergy`.

## Settlement assessment

Cross-enterprise output flow is **mostly live and settled**: real ledger postings, real inventory decrements, distinct output ids, and no zero-quantity residue. It is **not strictly mint-once** because the value-added duplicate guard is conditioned on the output lot still being unsold. That is a source-verified defect with an exact fix, not a runtime-probed observation.

## Fix priorities

1. Make the value-added duplicate guard unconditional on source lot id (`value-added-processing.ts:595-603`).
2. Add lineage to the observation (`engine/observe.ts#Observation` / `tools/registry/observe.ts#get_inventory`).
3. Add a typed non-throwing consume wrapper for tool-facing callers (`storage-logistics.ts#consumeInventoryQuantity`).
4. Clarify the field-to-energy doc wording (no inventory input is consumed).
