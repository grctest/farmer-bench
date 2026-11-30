# Stage 3 — Intake (bin-and-silo steward farmer)

Stage verdict: **Partially functional.** Evidence: **source-verified**.

## Scope
`store_grain` and `manage_storage action=move`: catalog handling class, bushel/root units, destination capacity, transfer semantics, moisture-spread rejection, overflow recovery, idempotent moves, mixing compatibility (L-42-4).

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `store_grain`, `manage_storage action=move` registered once. | source-verified |
| Reachable | Destination capacity checked (`storageCapacityAvailable:371`); units via `rootQuantityCwt:79`. | source-verified |
| Executed | `transferGrainLot:515` (alias `moveGrainLot:725`) moves quantity with capacity checks. | source-verified |
| Effective | Moisture spread via `binMixingDecision:743` / `binMixingSpreadPct:824`; handling class not in the gate (L-42-4). | source-verified |
| Observable/recoverable | Specific overflow/spread rejection codes; source lot unchanged on reject. | source-verified |
| Settled/durable | Lots/structures persist; `assertBinEntryState:361`. | source-verified |
| Repeatable/economical | Duplicate moves operate on persisted quantities; no runtime probe. | source-verified (not runtime-probed) |

## Complete trace
- **Tool/action/schema:** `store_grain(lotId?, productId, quantity, unit, structureId)`, `manage_storage(action=move, from, to, quantity)`.
- **Registration/availability:** `registry/storage.ts`; `TOOL_REGISTRY:579`.
- **Handler:** storage intake/move handlers.
- **Engine mutation:** `storage-logistics.ts#transferGrainLot:515`, `#storageCapacityAvailable:371`, `#rootQuantityCwt:79`.
- **Scheduler/Night caller:** none for transfers.
- **Persisted state/invariants:** lots, structure occupancy; `assertBinEntryState:361`.
- **Observation/alert:** `get_storage_status`; `buildObservation:2702`.
- **Ledger/NAV:** no cash posting for internal moves.
- **Exact symbols:** `src/farmbench/engine/storage-logistics.ts:79,371,515,725,743,824`; `src/farmbench/engine/drying.ts:642`.

## Positive path
Move a compatible lot into a prepped bin; assert capacity and moisture checks pass and quantity is conserved.

## Negative / guard path
Move into a full bin or across an excessive moisture spread; assert rejection with no partial transfer. Handling-class incompatibility is currently not gated (L-42-4).

## Findings raised in this stage
L-42-4 (Low).

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — L-42-4 remains open in current source. Current relevant symbols: `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C`, `src/farmbench/engine/infrastructure-assets.ts#COLD_STORE_FLOOD_PROTECTION_FACTOR`, `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop`. Historical stage analysis above is retained; no runtime probe was run.
