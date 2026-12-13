# Stage 7: Failure modes and recovery

Entities `seed-*` / variety ids. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Failure | Rejection | Specific? | Non-destructive? | Recovery |
|---|---|---|---|---|
| Insufficient seed inventory | `requireSeedInventoryForPlantOrder` refuses before booking (`src/farmbench/tools/registry-work-order-planting.ts:1551-1555`) | Yes | Yes | `order_input` |
| Insufficient cash | Catalog-priced seed purchase refuses with `INSUFFICIENT_FUNDS` / `COD_REQUIRED` (`src/farmbench/engine/input-market.ts:839-848`) | Yes | Yes | Credit or smaller order |
| Wrong crop/unit | Seed lot unit is matched to the crop rate unit (`src/farmbench/tools/registry-work-order-planting.ts:419-433`) | Yes | Yes | Buy the matching SKU |
| Unknown variety | `UNKNOWN_VARIETY` with the available list (`:735-754`) | Yes | Yes | Choose a listed id |
| Field occupied | `FIELD_OCCUPIED` (`:794-800`) | Yes | Yes | Harvest/terminate or replant |
| Replant needed | `REPLANT_REQUIRED` with replant economics (`:801-831`) | Yes | Yes | Pass `replant: true` |
| Untrafficable soil | `FIELD_NOT_TRAFFICABLE` (`:832-839`) | Yes | Yes | Wait or override |
| Duplicate planting | A second plant on the same field is refused as `FIELD_OCCUPIED`; a bound order consumes seed once (`:1599-1620`) | Yes | Yes | n/a |

## Trace

- Public tool: `plant_field`.
- Handler: `createPlantingWorkOrder` (`src/farmbench/tools/registry-work-order-planting.ts:723`).
- Persisted state/invariants: no mutation on refusal; stand validated by `assertCropStands` (`src/farmbench/engine/state/invariants.ts`).
- Observation: structured `data` and enabling tools.

## Findings

None at this stage.

## Stage verdict

**Pass.**
