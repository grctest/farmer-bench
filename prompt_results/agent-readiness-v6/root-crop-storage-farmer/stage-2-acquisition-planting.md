# Stage 2 — Acquisition and planting

Tools: `order_input` (`M/A/E`), `plant_field` (`*`, zone-aware). Setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | `seed-potato` and `seed-sugar_beet` catalog products exist; `plant_field` is registered with `zoneId`/`zones[]` | source-verified | `src/farmbench/catalog/data/products/seed.json:182,198`; `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`; `lat.md/crop-operations.md` |
| Reachable | Planting requires seed inventory/work order; refuge and residual-herbicide gates apply | source-verified | `src/farmbench/engine/input-market.ts#requireSeedInventoryForPlantOrder`; `lat.md/crops.md` |
| Executed | `createPlantingWorkOrder` → scheduler completion → `applyPlantCompletion` | source-verified (symbols) | `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`; `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` |
| Effective | Rotation memory: potato/sugar beet interval is 3 years; field history keeps four seasons and applies interval + consecutive penalties | source-verified | `lat.md/crop-quality.md` via `lat.md/crops.md#Crop quality and rotation memory`; `src/farmbench/engine/field-history.ts#rotationAcceptance` |
| Observable/recoverable | Planting rejection/coverage and cold-seedbed notices are surfaced; a zoned planting is per-zone | source-verified | `lat.md/crops.md#Planting timing and weather losses` |
| Settled/durable | Seed consumption and stand persist through the work order; invariant-checked field state | source-verified (design) / not re-probed | `lat.md/state-seams.md`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |
| Repeatable/economical | A second planting cycle is structurally possible; profitability not established | not re-probed | — |

## Trace

- **Tool/schema:** `order_input` orders catalog seed; `plant_field` takes field, crop, acres, zone scope, machine/operator.
- **Registration/availability:** `plant_field` phase-free; input ordering phase-gated by market hours (`M/A/E`).
- **Handler:** planting work order is created, then completed by the scheduler; `applyPlantCompletion` folds date, herbicide and unharvested-carryover fitness into one persisted product.
- **Engine mutation:** stand creation (`phenology.ts#createCropStand`), seed lot consumption.
- **Scheduler/Night caller:** work-order scheduler; no Night settlement for planting itself.
- **Persisted state/invariants:** `CropStand`, `fieldHistory`, seed lot inventory.
- **Observation/alert:** seed-shortage alerts name `order_input`; planting coverage and cold-seedbed notices.
- **Ledger/NAV:** seed cost posts; growing-crop value enters NAV via `crop-valuation.ts#growingCropValueCents`.
- **Source symbol:** `src/farmbench/engine/crop-completion.ts#applyPlantCompletion`, `src/farmbench/engine/input-market.ts#requireSeedInventoryForPlantOrder`.

## Verdict

Partially verified, technically functional on the read evidence: catalog IDs exist and the planting seam is implemented. No defect was established for this stage; runtime success is not claimed.
