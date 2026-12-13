# Stage 2 - Work enabled and compatibility

**Verdict: Partially functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Loader carries `construct`; attachments also carry `construct` | `src/farmbench/catalog/data/equipment.json` (`skid_loader`, `skid_loader_bucket`, `skid_loader_blade`, `skid_loader_forks`) | source-verified |
| Configure validates capability, header/mount and loader sub-task suitability + rating | `src/farmbench/engine/machinery.ts#checkMachineConfigure`; `src/farmbench/engine/application-constraints.ts#constructAttachmentGate`, `#ATTACHMENT_CONSTRUCT_SUITABILITY` | source-verified |
| Attachment switch 0.5 h at 8 kph | `src/farmbench/engine/machinery.ts#ATTACH_SWITCH_HOURS` (0.5), `#SWITCH_TRAVEL_KMH` (8), `#checkMachineConfigure` (`switchHours`, `switchKm`) | source-verified |
| Construct work order requires `structureId`/`assetId` and stamps a published 10-point gain | `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`; `src/farmbench/engine/infrastructure-assets.ts#CONSTRUCT_CONDITION_GAIN_PCT` | source-verified |
| Completion changes persisted structure condition and resale | `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction` | source-verified |
| Non-construction job refused | `checkMachineConfigure` (`IMPLEMENT_INCOMPATIBLE` when the implement cannot perform the operation) | source-verified |

## Finding

- **SKL-F01 (Medium)**: `configure_machine` resolves an attachment by fleet machine ID *or* by bare catalog ID and never checks that an attachment named from the catalog is owned/delivered. The catalog prices `skid_loader_bucket` (150,000 c), `skid_loader_blade` (180,000 c) and `skid_loader_forks` (165,000 c) as machines, so a caller can switch to a "configured" blade or forks after paying only the 0.5 h switch time. Fix: require a delivered fleet attachment (or charge the catalog price at configure). Regression: positive - configuring an unowned attachment is refused with `IMPLEMENT_INCOMPATIBLE` and an `enablingTool: buy_machine`; negative - an owned attachment still switches at 0.5 h / 8 kph.

## Notes

- Suitability is not a caller label: the sub-task gate reads the persisted attachment ID and catalog rating; a blade cannot grade-and-dig, and an overload is refused (`LOADER_OVERLOAD`).
- `constructReady` is set only when a machine was actually bound at completion (`machineId !== null`), so a job without a loader cannot be repaired for free.
