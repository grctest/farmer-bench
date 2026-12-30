# 6. Interaction with the enterprise it serves

## Scope

Search for a live consumer of this field_entrance's condition:
`structureProvidesService` is called only for barn/shed and
`failedStorageSpoilageFactor` only for a linked bin, silo or flower cooler. If
no live read consumes the `field_entrance` condition, record that as the finding
rather than assuming the interaction exists; if one does, require it to change
persisted service state and not only publish a notice.

## Verdict

**Partially functional.** One live consumer does read the field_entrance
condition: `applyInfrastructureServiceDerates` derives
`field.drainage.assetServiceFactor` from the failed/derated asset and
`effectiveDrainageCoefficientMmPerDay` reads it, so a failed entrance changes
the tile drainage coefficient (and therefore trafficability) on a tiled field.
A failed entrance also blocks field work (stage 04). But the **general**
`field.infrastructureServiceFactor` is persisted and has **no reader** (FE-05);
on an untiled field a failed entrance has no condition-derived service
consequence beyond the coarse `failed` block. A healthy entrance provides no
positive service at all (FE-06).

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Live drainage consumer | pass | source-verified | `applyInfrastructureServiceDerates` (`infrastructure-service.ts` 262–289) writes `field.drainage.assetServiceFactor = drainageAssetServiceFactor`; `effectiveDrainageCoefficientMmPerDay` (`tile-drainage.ts` 266–282) multiplies `assetService`; `drainageTrafficabilityGain` (450–460) reads the effective coefficient |
| Derate magnitudes | pass | source-verified | `INFRASTRUCTURE_SERVICE_DERATES.field_entrance = 0.8`; healthy (condition 100 or absent) = 1, failed = 0.8 |
| General field derate | **fail** | source-verified | `fieldInfrastructureServiceFactor` (230–250) writes `field.infrastructureServiceFactor`; repository-wide search finds only the writer and its own equality check — no agronomy/status/observation reader (FE-05) |
| Field block consumer | pass | source-verified | `infrastructureBlocksField` reads failed; scheduler + pasture gate use it (stage 04) |
| Barn/shed service | not this asset | source-verified | `structureProvidesService` callers: `housing.ts` 320 and `machinery-logistics.ts` 1521 (barn/shed only) |
| Storage spoilage | not this asset | source-verified | `failedStorageSpoilageFactor` callers: `crop-quality.ts` 1401, `market-system.ts` 652, `registry/storage.ts` 2686; the linked asset must be `grain_bin`, `silo` or `flower_cooler` |
| Conditions change persisted service | partial | source-verified | drainage path changes persisted `tile-drainage.ts` input; general path does not |
| No positive service | **fail (economic)** | source-verified | `infrastructureKindFactor` returns 1 with no matching asset; `infrastructureServiceFactor` returns 1 with no matching asset (FE-06) |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Condition source | `InfrastructureAssetState.conditionPct` and `failed` | source-verified |
| Derate authority | `infrastructureServiceFactor` (128–169) → `infrastructureKindFactor` (197–206, floor 0.8) → `drainageAssetServiceFactor` (215–227) → `fieldInfrastructureServiceFactor` (230–250) | source-verified |
| Persisted service state | `applyInfrastructureServiceDerates` writes `field.drainage.assetServiceFactor` and `field.infrastructureServiceFactor`; called after add / inspect / repair / weather / flood / construction | source-verified |
| Agronomy consumer | `tile-drainage.ts#effectiveDrainageCoefficientMmPerDay` only reads `field.drainage.assetServiceFactor` | source-verified |
| Read-only consumer | `get_infrastructure_status.serviceFactor` via `infrastructureKindFactor`; `projectAssetWatch` `serviceState` via `infrastructureKindFactor` | source-verified |
| Observation | `assetWatch` affects `['field_access']` for `entrance`; `infrastructure.assets` row exposes condition/whether failed | source-verified |
| Ledger/NAV | no direct enterprise cash flow; service derates are physical | source-verified |
| Exact source symbols | `infrastructureServiceFactor`, `infrastructureKindFactor`, `drainageAssetServiceFactor`, `fieldInfrastructureServiceFactor`, `applyInfrastructureServiceDerates`, `effectiveDrainageCoefficientMmPerDay`, `infrastructureBlocksField` | source-verified |

## Notes

- A field with no tile system has `field.drainage === undefined`; the general
  `field.infrastructureServiceFactor` is still written to every field but is
  not read anywhere, so an untiled field's only service consequence from a
  failed entrance is the work block.
- The asset kind is intentionally not a storage or housing asset, so the barn
  and spoilage paths are correctly out of scope; the prompt's "storage
  protection, housing, power or theft loss" does not exist for this kind.
- `DRAINAGE_ASSET_KINDS` includes `field_entrance`, so the drainage path is the
  designed enterprise link; it is real but partial.

## Evidence class

`source-verified`. No runtime probe was run.
