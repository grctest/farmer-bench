# Stage 1 — Identity and isolation

Fixed setup: seed 42, ruleset `realism_v1`, opening "standard diversified farm", 365 days, runtime **not re-probed**.

Goal: `isApprovedSeedSku` and `seedSkuGateMet` resolve the farm's seed SKUs through planting so a seed crop is distinct from a commercial grain crop.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Yes | planting verbs gated in `src/farmbench/tools/registry-work-order-planting.ts:1223` and `2020` | source-verified |
| Reachable | Yes | approved-SKU list comes from programme terms (`SPECIALTY_PROGRAMME_TERMS`, `src/farmbench/engine/specialty-contracts.ts:684+`) | source-verified |
| Executed | Yes | `isApprovedSeedSku` (`specialty-contracts.ts:597`) and `seedSkuGateMet` (line 638) | source-verified |
| Effective | Partially | gate fails open when programme or SKU is absent (SP-03) | source-verified |
| Observable/recoverable | Yes | `UNKNOWN_PRODUCT` refusal names the seed sku (`registry-work-order-activation.ts:683-692`) | source-verified |
| Settled/durable | Yes | contract linkage persisted on the planting effect | source-verified |
| Repeatable/economical | Yes | same gate on whole-field and zoned planting | source-verified |

## Stage trace

- Tool/schema: `plant_field`, `create_planting_work_order`.
- Registration/availability: `TOOL_REGISTRY`.
- Handler: planting creation → `seedSkuGateMet`; activation → `seedSkuGateMet` (`registry-work-order-activation.ts:678-693`).
- Engine mutation: stand created with `seedSkuId` (`src/farmbench/engine/crop-zones.ts:557-559`).
- Scheduler/Night: `runScheduler`.
- Persisted state/invariants: seed lot `specialtyIdentity`.
- Observation/alert: refusal codes.
- Ledger/NAV: seed expense.

## Notes

Isolation is checked at specialty sampling/delivery, not at planting: `src/farmbench/tools/registry/markets-specialty.ts:737-747` compares the field distance to `IP_ISOLATION_REQUIRED_M` (50 m). A field can therefore be planted inside the isolation distance and only fail at delivery (SP-04). The prompt's citation of `src/farmbench/engine/agronomy.ts#isApprovedSeedSku` is stale; the current owner is `specialty-contracts.ts` (SP-05).

**Result: partially functional.**
